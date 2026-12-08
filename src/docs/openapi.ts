/** OpenAPI 3 specification served by Swagger UI at /api-docs */
const idParam = (name: string, description: string) => ({
  name, in: 'path', required: true, schema: { type: 'string' }, description,
});
const pageParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
];
const err = (description: string) => ({
  description, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});
const json = (ref: string) => ({ 'application/json': { schema: { $ref: `#/components/schemas/${ref}` } } });
const secured = [{ bearerAuth: [] }];

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Movie Reviews API',
    version: '1.0.0',
    description:
      'REST API for managing movies and reviews.\n\n'
      + '**Access rules:** reading is public; creating requires a JWT; editing/deleting is allowed only to the creator or an admin. '
      + 'Each user can review a movie once. Deleting a movie deletes its reviews.\n\n'
      + 'Get a token from `/api/auth/register` or `/api/auth/login`, then click **Authorize** and paste it.',
  },
  servers: [{ url: '/' }],
  tags: [{ name: 'Auth' }, { name: 'Movies' }, { name: 'Reviews' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        properties: { error: { type: 'string' }, details: { type: 'object' } },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' }, username: { type: 'string' }, email: { type: 'string' },
          role: { type: 'string', enum: ['user', 'admin'] }, createdAt: { type: 'string', format: 'date-time' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: { user: { $ref: '#/components/schemas/User' }, token: { type: 'string' } },
      },
      RegisterInput: {
        type: 'object',
        required: ['username', 'email', 'password'],
        properties: {
          username: { type: 'string', example: 'amitay_l', minLength: 3, maxLength: 30 },
          email: { type: 'string', format: 'email', example: 'amitay@example.com' },
          password: { type: 'string', minLength: 8, example: 'Str0ngPass!' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'amitay@example.com' },
          password: { type: 'string', example: 'Str0ngPass!' },
        },
      },
      MovieInput: {
        type: 'object',
        required: ['title', 'releaseYear', 'director'],
        properties: {
          title: { type: 'string', example: 'Inception' },
          releaseYear: { type: 'integer', example: 2010 },
          genres: { type: 'array', items: { type: 'string' }, example: ['Sci-Fi', 'Thriller'] },
          director: { type: 'string', example: 'Christopher Nolan' },
          actors: { type: 'array', items: { type: 'string' }, example: ['Leonardo DiCaprio', 'Elliot Page'] },
          description: { type: 'string', example: 'A thief who steals corporate secrets through dream-sharing technology.' },
        },
      },
      Movie: {
        allOf: [
          { $ref: '#/components/schemas/MovieInput' },
          {
            type: 'object',
            properties: {
              id: { type: 'string' },
              createdBy: { type: 'string', description: 'Id of the user who added the movie' },
              reviewCount: { type: 'integer', example: 3 },
              averageRating: { type: 'number', nullable: true, example: 8.7 },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },
      MoviePage: {
        type: 'object',
        properties: {
          items: { type: 'array', items: { $ref: '#/components/schemas/Movie' } },
          total: { type: 'integer' }, page: { type: 'integer' }, limit: { type: 'integer' },
        },
      },
      ReviewInput: {
        type: 'object',
        required: ['rating'],
        properties: {
          rating: { type: 'integer', minimum: 1, maximum: 10, example: 9 },
          text: { type: 'string', example: 'Mind-bending and beautifully shot.' },
        },
      },
      Review: {
        allOf: [
          { $ref: '#/components/schemas/ReviewInput' },
          {
            type: 'object',
            properties: {
              id: { type: 'string' }, movieId: { type: 'string' }, userId: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },
      ReviewPage: {
        type: 'object',
        properties: {
          items: { type: 'array', items: { $ref: '#/components/schemas/Review' } },
          total: { type: 'integer' }, page: { type: 'integer' }, limit: { type: 'integer' },
        },
      },
    },
  },
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Auth'], summary: 'Register a new user',
        requestBody: { required: true, content: json('RegisterInput') },
        responses: {
          201: { description: 'Created', content: json('AuthResponse') },
          400: err('Validation failed'), 409: err('Email or username already in use'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Log in and receive a JWT',
        requestBody: { required: true, content: json('LoginInput') },
        responses: { 200: { description: 'OK', content: json('AuthResponse') }, 401: err('Invalid email or password') },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'], summary: 'Current user profile', security: secured,
        responses: { 200: { description: 'OK', content: json('User') }, 401: err('Not authenticated') },
      },
    },
    '/api/movies': {
      get: {
        tags: ['Movies'], summary: 'Search / list movies',
        parameters: [
          { name: 'title', in: 'query', schema: { type: 'string' }, description: 'Partial, case-insensitive' },
          { name: 'genre', in: 'query', schema: { type: 'string' }, description: 'Exact genre, case-insensitive' },
          { name: 'director', in: 'query', schema: { type: 'string' } },
          { name: 'actor', in: 'query', schema: { type: 'string' } },
          { name: 'year', in: 'query', schema: { type: 'integer' } },
          ...pageParams,
        ],
        responses: { 200: { description: 'OK', content: json('MoviePage') }, 400: err('Invalid query') },
      },
      post: {
        tags: ['Movies'], summary: 'Add a movie', security: secured,
        requestBody: { required: true, content: json('MovieInput') },
        responses: { 201: { description: 'Created', content: json('Movie') }, 400: err('Validation failed'), 401: err('Not authenticated') },
      },
    },
    '/api/movies/{id}': {
      parameters: [idParam('id', 'Movie id')],
      get: {
        tags: ['Movies'], summary: 'Movie details, including review count and average rating',
        responses: { 200: { description: 'OK', content: json('Movie') }, 404: err('Movie not found') },
      },
      put: {
        tags: ['Movies'], summary: 'Update a movie (creator or admin)', security: secured,
        requestBody: { required: true, content: json('MovieInput') },
        responses: {
          200: { description: 'OK', content: json('Movie') }, 400: err('Validation failed'),
          401: err('Not authenticated'), 403: err('Not the creator'), 404: err('Movie not found'),
        },
      },
      delete: {
        tags: ['Movies'], summary: 'Delete a movie and its reviews (creator or admin)', security: secured,
        responses: { 204: { description: 'Deleted' }, 401: err('Not authenticated'), 403: err('Not the creator'), 404: err('Movie not found') },
      },
    },
    '/api/movies/{movieId}/reviews': {
      parameters: [idParam('movieId', 'Movie id')],
      get: {
        tags: ['Reviews'], summary: 'List reviews of a movie (newest first)', parameters: pageParams,
        responses: { 200: { description: 'OK', content: json('ReviewPage') }, 404: err('Movie not found') },
      },
      post: {
        tags: ['Reviews'], summary: 'Review a movie (once per user)', security: secured,
        requestBody: { required: true, content: json('ReviewInput') },
        responses: {
          201: { description: 'Created', content: json('Review') }, 400: err('Validation failed'),
          401: err('Not authenticated'), 404: err('Movie not found'), 409: err('Already reviewed'),
        },
      },
    },
    '/api/reviews/{id}': {
      parameters: [idParam('id', 'Review id')],
      get: {
        tags: ['Reviews'], summary: 'Get a review',
        responses: { 200: { description: 'OK', content: json('Review') }, 404: err('Review not found') },
      },
      put: {
        tags: ['Reviews'], summary: 'Update a review (author or admin)', security: secured,
        requestBody: { required: true, content: json('ReviewInput') },
        responses: {
          200: { description: 'OK', content: json('Review') }, 400: err('Validation failed'),
          401: err('Not authenticated'), 403: err('Not the author'), 404: err('Review not found'),
        },
      },
      delete: {
        tags: ['Reviews'], summary: 'Delete a review (author or admin)', security: secured,
        responses: { 204: { description: 'Deleted' }, 401: err('Not authenticated'), 403: err('Not the author'), 404: err('Review not found') },
      },
    },
  },
};
