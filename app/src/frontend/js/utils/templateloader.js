export function getTemplate(name) {
  const promise = fetch(`/templates/${name}.html`)
    .then((response) => {
      if (!response.ok) {
        throw new Error("Could not load template");
      }
      return response.text();
    })
    .then((htmlContent) => {
      const templateWrapper = document.createElement("template");
      templateWrapper.innerHTML = htmlContent.trim();
      return templateWrapper.content.firstElementChild;
    })
    .catch((error) => {
      console.error(error);
      return null;
    });

  return promise;
}
