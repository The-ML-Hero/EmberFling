/* Runs the game outside claude.ai: clip sharing through the phone's share sheet or a download, plus offline play. */
(function () {
  const save = async ({ filename, data }) => {
    const f = new File([data], filename, { type: data.type });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], title: 'Emberfling' }); return { status: 'saved' }; }
      catch (e) { if (e.name === 'AbortError') throw { code: 'declined' }; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return { status: 'saved' };
  };
  window.claude = { use: async n => n === 'downloads' ? { save } : null };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
