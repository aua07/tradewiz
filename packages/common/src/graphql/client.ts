import { ApolloClient, InMemoryCache, ApolloLink, HttpLink } from '@apollo/client';
import { BatchHttpLink } from '@apollo/client/link/batch-http';
import { RetryLink } from '@apollo/client/link/retry';
import { onError } from '@apollo/client/link/error';
import { setContext } from '@apollo/client/link/context';

export const createApolloClient = (options = {}) => {
  // Create the batch HTTP link for query batching
  const batchLink = new BatchHttpLink({
    uri: process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT,
    batchMax: 5, // Max number of operations to batch
    batchInterval: 20, // Wait time in ms before sending batch
  });

  // Create regular HTTP link for mutations and non-batchable queries
  const httpLink = new HttpLink({
    uri: process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT,
  });

  // Retry link for automatic retry on network failures
  const retryLink = new RetryLink({
    delay: {
      initial: 300,
      max: 3000,
      jitter: true
    },
    attempts: {
      max: 5,
      retryIf: (error, _operation) => !!error
    }
  });

  // Error handling link
  const errorLink = onError(({ graphQLErrors, networkError, operation, forward }) => {
    if (graphQLErrors) {
      graphQLErrors.forEach(({ message, locations, path }) => {
        console.error(
          `[GraphQL error]: Message: ${message}, Location: ${locations}, Path: ${path}`
        );
      });
    }
    if (networkError) {
      console.error(`[Network error]: ${networkError}`);
    }
  });

  // Authentication link
  const authLink = setContext((_, { headers }) => {
    const token = localStorage.getItem('auth_token');
    return {
      headers: {
        ...headers,
        authorization: token ? `Bearer ${token}` : "",
      }
    };
  });

  // Cache configuration
  const cache = new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          trades: {
            // Merge function for pagination
            keyArgs: ['filter'],
            merge(existing = [], incoming, { args }) {
              if (args?.offset === 0) {
                return incoming;
              }
              return [...existing, ...incoming];
            }
          }
        }
      }
    }
  });

  // Combine all links
  const link = ApolloLink.split(
    operation => operation.getContext().batched !== false,
    batchLink,
    httpLink
  );

  // Create and configure the client
  return new ApolloClient({
    link: ApolloLink.from([
      authLink,
      errorLink,
      retryLink,
      link
    ]),
    cache,
    defaultOptions: {
      watchQuery: {
        fetchPolicy: 'cache-and-network',
        errorPolicy: 'ignore',
      },
      query: {
        fetchPolicy: 'cache-first',
        errorPolicy: 'all',
      },
      mutate: {
        errorPolicy: 'all',
      },
    },
    ...options
  });
};