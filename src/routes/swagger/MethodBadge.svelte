<script lang="ts">
  interface Props {
    method: string;
    size?: 'sm' | 'md';
  }

  let { method, size = 'md' }: Props = $props();

  const colors: Record<string, string> = {
    get: 'bg-sky-500 text-white',
    post: 'bg-emerald-500 text-white',
    put: 'bg-amber-500 text-white',
    patch: 'bg-teal-500 text-white',
    delete: 'bg-rose-500 text-white',
    options: 'bg-violet-500 text-white',
    head: 'bg-slate-500 text-white',
    trace: 'bg-slate-500 text-white',
    query: 'bg-indigo-500 text-white',
  };

  let color = $derived(colors[method.toLowerCase()] ?? 'bg-gray-500 text-white');
  let sizing = $derived(size === 'sm' ? 'text-[11px] px-2 py-0.5 min-w-[54px]' : 'text-sm px-3 py-1 min-w-[74px]');
</script>

<span
  class={`inline-flex items-center justify-center rounded font-bold uppercase tracking-wide ${color} ${sizing}`}
>
  {method}
</span>
