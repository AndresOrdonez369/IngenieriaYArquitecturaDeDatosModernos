// Course-wide settings. REPO is the public GitHub repository (format: "user/repo") used by the Colab buttons.
// Colab opens the notebook as it is on GitHub: push the repository so it shows the latest version.
window.CURSO = {
  REPO: 'AndresOrdonez369/IngenieriaYArquitecturaDeDatosModernos',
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
