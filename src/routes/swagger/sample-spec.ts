/**
 * Spécification de démonstration utilisée par la page /swagger.
 *
 * NB: le type public de la librairie n'exporte pas `OpenAPIObject` (voir le
 * rapport "lacunes" de la page swagger) : on écrit donc ce document en objet
 * littéral non typé, exactement comme le prop `spec` de `<Root>` l'attend
 * (`string | object`).
 *
 * Le serveur pointe vers l'API publique JSONPlaceholder, ce qui permet à
 * "Try it out" d'effectuer de vraies requêtes HTTP fonctionnelles (GET, et
 * POST/PUT/PATCH/DELETE simulés par le service, qui répondent normalement
 * sans jamais persister de données).
 */
export const sampleSpec = {
  openapi: '3.2.0',
  info: {
    title: 'JSONPlaceholder Demo API',
    version: '1.0.0',
    summary: 'API de démonstration pour la librairie svelte-headless-openapi',
    description:
      'Cette spécification documente le service public **JSONPlaceholder**, '
      + 'utilisé ici uniquement pour donner un exemple fonctionnel de '
      + '"Try it out" (les requêtes GET renvoient de vraies données, les '
      + 'requêtes d\'écriture sont simulées et ne persistent rien côté serveur).',
    contact: {
      name: 'svelte-headless-openapi',
      url: 'https://jsonplaceholder.typicode.com',
    },
    license: {
      name: 'MIT',
    },
  },
  servers: [
    { url: 'https://jsonplaceholder.typicode.com', description: 'Serveur de démonstration (public)' },
    { url: 'https://jsonplaceholder.typicode.com/', description: 'Variante avec slash final (test de résolution d\'URL)' },
  ],
  tags: [
    { name: 'Posts', description: 'Articles publiés par les utilisateurs' },
    { name: 'Comments', description: 'Commentaires laissés sur les articles' },
    { name: 'Users', description: 'Comptes utilisateurs' },
  ],
  security: [{ DemoBearerAuth: [] }],
  paths: {
    '/posts': {
      get: {
        tags: ['Posts'],
        summary: 'Lister les articles',
        description: 'Retourne la liste des articles, avec un filtrage optionnel par auteur.',
        operationId: 'listPosts',
        parameters: [
          {
            name: 'userId',
            in: 'query',
            description: 'Ne retourner que les articles de cet auteur',
            required: false,
            schema: { type: 'integer', minimum: 1, maximum: 10 },
          },
          {
            name: '_limit',
            in: 'query',
            description: 'Nombre maximum de résultats',
            required: false,
            schema: { type: 'integer', default: 10, minimum: 1 },
          },
          {
            name: '_sort',
            in: 'query',
            description: 'Champ utilisé pour trier les résultats',
            required: false,
            schema: { type: 'string', enum: ['id', 'title', 'userId'] },
          },
        ],
        responses: {
          '200': {
            description: 'Liste des articles',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Post' } },
              },
            },
          },
          default: { $ref: '#/components/responses/Error' },
        },
      },
      post: {
        tags: ['Posts'],
        summary: 'Créer un article',
        description: 'Crée un nouvel article (réponse simulée par le serveur de démonstration).',
        operationId: 'createPost',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/NewPost' },
              examples: {
                exemple: {
                  summary: 'Article minimal',
                  value: { userId: 1, title: 'Mon titre', body: 'Le contenu de mon article.' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Article créé',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Post' } } },
          },
        },
      },
    },
    '/posts/{postId}': {
      parameters: [{ $ref: '#/components/parameters/PostIdParam' }],
      get: {
        tags: ['Posts'],
        summary: 'Récupérer un article',
        operationId: 'getPost',
        responses: {
          '200': {
            description: 'Article trouvé',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Post' } } },
          },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Posts'],
        summary: 'Remplacer un article',
        operationId: 'replacePost',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/NewPost' } } },
        },
        responses: {
          '200': {
            description: 'Article remplacé',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Post' } } },
          },
        },
      },
      patch: {
        tags: ['Posts'],
        summary: 'Mettre à jour partiellement un article',
        operationId: 'patchPost',
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/PatchPost' } } },
        },
        responses: {
          '200': {
            description: 'Article mis à jour',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Post' } } },
          },
        },
      },
      delete: {
        tags: ['Posts'],
        summary: 'Supprimer un article',
        operationId: 'deletePost',
        responses: {
          '200': { description: 'Article supprimé' },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/posts/{postId}/comments': {
      parameters: [{ $ref: '#/components/parameters/PostIdParam' }],
      get: {
        tags: ['Comments'],
        summary: 'Lister les commentaires d\'un article',
        operationId: 'listPostComments',
        responses: {
          '200': {
            description: 'Liste des commentaires',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Comment' } },
              },
            },
          },
        },
      },
    },
    '/comments': {
      get: {
        tags: ['Comments'],
        summary: 'Lister les commentaires',
        operationId: 'listComments',
        parameters: [
          {
            name: 'postId',
            in: 'query',
            description: 'Ne retourner que les commentaires de cet article',
            required: false,
            schema: { type: 'integer', minimum: 1, maximum: 100 },
          },
        ],
        responses: {
          '200': {
            description: 'Liste des commentaires',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Comment' } },
              },
            },
          },
        },
      },
    },
    '/users': {
      get: {
        tags: ['Users'],
        summary: 'Lister les utilisateurs',
        operationId: 'listUsers',
        responses: {
          '200': {
            description: 'Liste des utilisateurs',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/User' } },
              },
            },
          },
        },
      },
    },
    '/users/{userId}': {
      get: {
        tags: ['Users'],
        summary: 'Récupérer un utilisateur',
        operationId: 'getUser',
        parameters: [
          {
            name: 'userId',
            in: 'path',
            required: true,
            description: 'Identifiant de l\'utilisateur',
            schema: { type: 'integer', minimum: 1, maximum: 10 },
          },
        ],
        responses: {
          '200': {
            description: 'Utilisateur trouvé',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } },
          },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/users/{userId}/albums': {
      get: {
        tags: ['Users'],
        summary: 'Lister les albums d\'un utilisateur',
        operationId: 'listUserAlbums',
        parameters: [
          {
            name: 'userId',
            in: 'path',
            required: true,
            schema: { type: 'integer', minimum: 1, maximum: 10 },
          },
        ],
        responses: {
          '200': {
            description: 'Liste des albums',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Album' } },
              },
            },
          },
        },
      },
    },
  },
  components: {
    parameters: {
      PostIdParam: {
        name: 'postId',
        in: 'path',
        required: true,
        description: 'Identifiant de l\'article',
        schema: { type: 'integer', minimum: 1, maximum: 100 },
      },
    },
    responses: {
      NotFound: {
        description: 'Ressource introuvable',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      Error: {
        description: 'Erreur inattendue',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
    },
    securitySchemes: {
      DemoBearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        in: 'header',
        description: 'Jeton facultatif : JSONPlaceholder ne le vérifie pas, mais il sera bien envoyé dans l\'entête `Authorization` afin de démontrer le flux "Authorize" de Swagger UI.',
      },
    },
    schemas: {
      Post: {
        description: 'Un article tel que retourné par l\'API',
        type: 'object',
        required: ['id', 'userId', 'title', 'body'],
        properties: {
          id: { type: 'integer', description: 'Identifiant unique', examples: [1] },
          userId: { type: 'integer', description: 'Auteur de l\'article', examples: [1] },
          title: { type: 'string', examples: ['sunt aut facere repellat'] },
          body: { type: 'string' },
        },
      },
      NewPost: {
        description: 'Payload de création d\'un article',
        type: 'object',
        required: ['userId', 'title', 'body'],
        properties: {
          userId: { type: 'integer' },
          title: { type: 'string' },
          body: { type: 'string' },
        },
      },
      PatchPost: {
        description: 'Payload de mise à jour partielle (tous les champs sont optionnels)',
        type: 'object',
        properties: {
          userId: { type: 'integer' },
          title: { type: 'string' },
          body: { type: 'string' },
        },
      },
      Comment: {
        description: 'Un commentaire laissé sur un article',
        type: 'object',
        required: ['id', 'postId', 'name', 'email', 'body'],
        properties: {
          id: { type: 'integer' },
          postId: { type: 'integer' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          body: { type: 'string' },
        },
      },
      Geo: {
        type: 'object',
        properties: {
          lat: { type: 'string' },
          lng: { type: 'string' },
        },
      },
      Address: {
        type: 'object',
        description: 'Adresse postale (contient une référence imbriquée vers `Geo`)',
        properties: {
          street: { type: 'string' },
          suite: { type: 'string' },
          city: { type: 'string' },
          zipcode: { type: 'string' },
          geo: { $ref: '#/components/schemas/Geo' },
        },
      },
      Company: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          catchPhrase: { type: 'string' },
          bs: { type: 'string' },
        },
      },
      User: {
        description: 'Un compte utilisateur (contient plusieurs références imbriquées)',
        type: 'object',
        required: ['id', 'name', 'email'],
        properties: {
          id: { type: 'integer' },
          name: { type: 'string' },
          username: { type: 'string' },
          email: { type: 'string', format: 'email' },
          address: { $ref: '#/components/schemas/Address' },
          phone: { type: 'string' },
          website: { type: 'string' },
          company: { $ref: '#/components/schemas/Company' },
        },
      },
      Album: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          userId: { type: 'integer' },
          title: { type: 'string' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          code: { type: 'integer' },
          message: { type: 'string' },
        },
      },
    },
  },
};
