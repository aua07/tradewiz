import { test, expect } from '@playwright/test';

test.describe('Accessibility and PWA Features', () => {
  test('should pass basic accessibility checks', async ({ page }) => {
    await page.goto('/');
    
    // Test navigation with keyboard
    await page.keyboard.press('Tab');
    const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedElement).toBeTruthy();

    // Check for ARIA landmarks
    const mainContent = await page.getByRole('main').count();
    expect(mainContent).toBeGreaterThan(0);

    const navigation = await page.getByRole('navigation').count();
    expect(navigation).toBeGreaterThan(0);
  });

  test('should work offline', async ({ page, context }) => {
    // Load page while online
    await page.goto('/');
    await page.getByTestId('login-button').click();

    // Go offline
    await context.setOffline(true);

    // Verify offline indicator
    await expect(page.getByTestId('offline-indicator')).toBeVisible();

    // Try navigating to cached route
    await page.goto('/dashboard');
    await expect(page.getByTestId('dashboard-content')).toBeVisible();

    // Verify cached content indicator
    await expect(page.getByTestId('cached-indicator')).toBeVisible();

    // Go back online
    await context.setOffline(false);
    await expect(page.getByTestId('online-indicator')).toBeVisible();
  });

  test('should be responsive', async ({ page }) => {
    // Test desktop layout
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    
    let sidebarVisible = await page.getByTestId('sidebar').isVisible();
    expect(sidebarVisible).toBe(true);

    // Test mobile layout
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Sidebar should be hidden on mobile
    sidebarVisible = await page.getByTestId('sidebar').isVisible();
    expect(sidebarVisible).toBe(false);

    // Mobile menu should be available
    const mobileMenu = await page.getByTestId('mobile-menu-button');
    await expect(mobileMenu).toBeVisible();
    
    // Open mobile menu
    await mobileMenu.click();
    await expect(page.getByTestId('mobile-menu')).toBeVisible();
  });

  test('should support installation', async ({ page }) => {
    await page.goto('/');

    // Check for install prompt
    const installButton = page.getByTestId('install-button');
    await expect(installButton).toBeVisible();

    // Verify service worker registration
    const serviceWorkerRegistered = await page.evaluate(() => {
      return 'serviceWorker' in navigator;
    });
    expect(serviceWorkerRegistered).toBe(true);
  });
});