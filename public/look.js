// Corre antes de desenhar, para não haver clarão branco. Num ficheiro à parte porque o site não aceita scripts dentro do HTML (firebase.json).
try { document.documentElement.dataset.look = localStorage.getItem('quiz.look') ?? 'sistema'; } catch {}
