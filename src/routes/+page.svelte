<script lang="ts">
  import type { OperationT } from '../types/index.ts';

  const operation: OperationT = $state({
    path: '/snoup',
    method: 'POST',
    operationData: {
      parameters: [{
        name: 'snoup',
        in: 'query',
      }],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'string',
            },
          },
        },
      },
      responses: {},
    },
  });

  let {method, path} = $derived(operation);
  let {summary} = $derived(operation.operationData);

  function methodToColor(method: string): string {
    switch (method) {
      case 'get': return 'bg-blue-100/40'
      case 'post': return 'bg-green-100/40'
      case 'put': return 'bg-orange-100/40'
      case 'delete': return 'bg-red-100/40'
      default: return 'bg-gray-100'
    }
  }
</script>
