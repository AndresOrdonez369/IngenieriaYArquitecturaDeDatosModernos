// Course-wide settings. Fill REPO once the GitHub repository exists (format: "user/repo").
// While it is empty, the "Abrir en Colab" buttons stay disabled and only the download works.
window.CURSO = {
  REPO: '',
  BRANCH: 'main',
};

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[data-colab]').forEach((a) => {
    const { REPO, BRANCH } = window.CURSO;
    if (REPO) {
      a.href = `https://colab.research.google.com/github/${REPO}/blob/${BRANCH}/${a.dataset.colab}`;
      a.target = '_blank';
      a.rel = 'noopener';
    } else {
      a.setAttribute('aria-disabled', 'true');
      a.title = 'Se activa cuando el repositorio esté publicado';
    }
  });
});
