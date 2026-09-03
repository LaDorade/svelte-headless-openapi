
<script lang="ts">
  import * as O from '$lib/index.js'
</script>

<O.Root spec="/spec.json">
  {#snippet loading()}
    loading...
  {/snippet}
  {#snippet error()}
    error.
  {/snippet}
  {#snippet children({resolvedOperations})}
    <div class="p-4">
      {#each resolvedOperations.filter(p => p.opData.ok) as operation (operation.method + operation.path)}
        <div
          class="text-sm w-full flex flex-col overflow-none bg-gray-50 border border-gray-200 rounded
            target:animate-hightlight
          "
        >
          <O.Operation {operation}>
            {#snippet children({
              request,
              parameterResolutions: resolvedParameters,
              requestBodyResolution: resolvedRequestBody,
              responseResolutions: resolvedResponses,
            })}
              {let open = $state(false)}
              {const {path, method} = operation}
              {const {summary} = operation.opData.obj}
              <button class="h-full w-full p-2 flex items-center gap-2 font-mono
                cursor-pointer  border-gray-200 hover:brightness-90"
                title={summary ?? path}
                class:border-b={open}
                onclick={() => open = !open}
              >
                <span class="text-base uppercase w-20">{method}</span>
                <span class="border-l border-gray-300 h-6"></span>
                <div class="pl-2 py-0.5 text-left text-nowrap w-full flex items-baseline gap-2 bg-geray-50 rounded overflow-hidden">
                  <span class="font-bold">{path}</span>
                  <i class="px-0.5 text-xs text-gray-600 italic truncate w-full">{summary}</i>
                  <span class="text-gray-600 ml-auto pr-2">{open ? '▲' : '▼'}</span>
                </div>
              </button>

              {#if open}
                {JSON.stringify(request, null, 2)}
                {const params = resolvedParameters.filter(p => p.ok)}
                <div class="p-4">
                  {#each params as {obj: param} (param)}
                    <O.Parameter parameter={param}>
                      {#snippet children({schemaResolution: resolvedSchema, getValue, setValue})}
                        <input
                          class="px-4 py-2 border border-gray-200 rounded placeholder:text-gray-500"
                          placeholder="Parameter value" bind:value={getValue, setValue}
                        />
                        {#if resolvedSchema}
                          {JSON.stringify(resolvedSchema.obj, null, 2)}
                        {/if}
                      {/snippet}
                    </O.Parameter>
                  {/each}
                </div>

                {#if resolvedRequestBody?.ok}
                  {const requestBody = resolvedRequestBody?.obj}
                  <div class="flex flex-col p-2 gap-2 border rounded border-gray-200">
                    <O.RequestBody {requestBody}>
                      {#snippet children({
                        mediaTypeResolutions: resolvedMediaTypes,
                        getActiveContentType: getActiveMediaType,
                        setActiveContentType: setActiveMediaType,
                        getValue,
                      })}
                        {const mediaTypes = resolvedMediaTypes.filter(p => p.ok)}

                        <select name="bodyMediaType" id="bodyMediaType"
                          bind:value={getActiveMediaType, setActiveMediaType}
                          class="border rounded border-gray-300"
                        >
                          {#each mediaTypes as {contentType: name} (name)}
                            <option value={name}>
                              {name}
                            </option>
                          {/each}
                        </select>

                        {#each mediaTypes as mediaType (mediaType)}
                          <O.MediaType mediaType={mediaType.obj} contentType={mediaType.contentType}>
                            {#snippet children({exampleResolutions: resolvedExamples, schemaResolution: resolvedSchema, getValue, setValue})}
                              {let viewtype: string = $state('schema')}
                              <div class="flex">
                                <span class="text-lg text-gray-800">
                                  {mediaType.contentType}
                                </span>
                                <select class="ml-auto" bind:value={viewtype}>
                                  <option value="edit">edit</option>
                                  <option value="schema">schema</option>
                                  <option value="examples">examples</option>
                                </select>
                              </div>
                              {#if viewtype === 'examples'}
                                {resolvedExamples}
                              {:else if viewtype === 'schema'}
                                {JSON.stringify(resolvedSchema?.obj)}
                              {:else}
                                <textarea class="border border-gray-50 rounded-lg bg-white p-2"
                                  bind:value={getValue, setValue}></textarea>
                              {/if}
                            {/snippet}
                          </O.MediaType>
                        {/each}

                        <div class="flex flex-col p-2 border-l border-gray-100">
                          <span class="text-lg w-fit border-b border-gray-100">
                            Body value:
                          </span>
                          <div class="whitespace-pre">
                            {getValue()}
                          </div>
                        </div>
                      {/snippet}
                    </O.RequestBody>
                  </div>
                {/if}


                <div class="flex flex-col p-2 gap-2 border rounded border-gray-200">
                  {const responses = resolvedResponses.filter(r => r.ok)}
                  {#each responses as response (response.code)}
                    <O.Response response={response.obj}>
                      {#snippet children({mediaTypeResolutions: resolvedMediaTypes})}
                        {response.code}
                        {#each resolvedMediaTypes.filter(m => m.ok) as {contentType: name, obj} (name)}
                          <div>{obj.schema?.type}</div>
                        {/each}
                      {/snippet}
                    </O.Response>
                  {/each}
                </div>

              {/if}
            {/snippet}
          </O.Operation>
        </div>
      {/each}
    </div>
  {/snippet}
</O.Root>
