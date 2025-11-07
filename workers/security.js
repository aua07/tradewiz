addEventListener('fetch', (event) => {
  event.respondWith(handleRequest(event.request));
});

async function handleRequest(request) {
  // Configure Cloudflare WAF protection
  const cf = request.cf;
  
  // Block known bad bots
  if (cf.botManagement.score < 30) {
    return new Response('Access denied', { status: 403 });
  }

  // Challenge suspicious requests
  if (cf.botManagement.score < 50) {
    return await fetch(request, {
      cf: {
        challengeTtl: 3600,
        challenge: true
      }
    });
  }

  // Rate limiting
  const ip = request.headers.get('CF-Connecting-IP');
  const rateLimitKey = `ratelimit:${ip}`;
  
  try {
    // Check rate limit
    const rateLimit = await checkRateLimit(rateLimitKey);
    if (!rateLimit.allowed) {
      return new Response('Too many requests', { status: 429 });
    }

    // Add DDoS mitigation headers
    const response = await fetch(request);
    const newResponse = new Response(response.body, response);
    
    newResponse.headers.set('X-XSS-Protection', '1; mode=block');
    newResponse.headers.set('X-Content-Type-Options', 'nosniff');
    newResponse.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    newResponse.headers.set('X-Frame-Options', 'DENY');
    
    return newResponse;
  } catch (error) {
    return new Response('Internal Server Error', { status: 500 });
  }
}

async function checkRateLimit(key) {
  const limit = 100; // requests per minute
  const window = 60; // seconds
  
  const counter = await fetch(`https://api.cloudflare.com/client/v4/user/workers/ratelimits/${key}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      limit,
      window
    })
  }).then(r => r.json());
  
  return {
    allowed: counter.success && counter.result.current <= limit,
    current: counter.result?.current || 0,
    limit,
    remaining: limit - (counter.result?.current || 0)
  };
}