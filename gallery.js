const databaseName = "john-alfie-sunset-gallery";
const storeName = "photos";
const photoInput = document.querySelector("#photo-input");
const photoGrid = document.querySelector("#photo-grid");
const emptyGallery = document.querySelector("#empty-gallery");
const photoCount = document.querySelector("#photo-count");
const statusMessage = document.querySelector("#gallery-status");

function openGalleryDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.addEventListener("upgradeneeded", () => {
      request.result.createObjectStore(storeName, { keyPath: "id", autoIncrement: true });
    });
    request.addEventListener("success", () => resolve(request.result), { once: true });
    request.addEventListener("error", () => reject(request.error), { once: true });
  });
}

function getPhotos(database) {
  return new Promise((resolve, reject) => {
    const request = database.transaction(storeName, "readonly").objectStore(storeName).getAll();
    request.addEventListener("success", () => resolve(request.result), { once: true });
    request.addEventListener("error", () => reject(request.error), { once: true });
  });
}

function savePhoto(database, photo) {
  return new Promise((resolve, reject) => {
    const request = database.transaction(storeName, "readwrite").objectStore(storeName).add(photo);
    request.addEventListener("success", () => resolve(), { once: true });
    request.addEventListener("error", () => reject(request.error), { once: true });
  });
}

function deletePhoto(database, id) {
  return new Promise((resolve, reject) => {
    const request = database.transaction(storeName, "readwrite").objectStore(storeName).delete(id);
    request.addEventListener("success", () => resolve(), { once: true });
    request.addEventListener("error", () => reject(request.error), { once: true });
  });
}

function renderPhotos(photos) {
  photoGrid.replaceChildren();
  photoCount.textContent = photos.length ? `(${photos.length})` : "";
  emptyGallery.hidden = photos.length > 0;
  photoGrid.hidden = photos.length === 0;

  photos.forEach((photo) => {
    const card = document.createElement("figure");
    card.className = "photo-card";

    const image = document.createElement("img");
    image.src = URL.createObjectURL(photo.image);
    image.alt = photo.name ? `Sunset photo: ${photo.name}` : "Sunset photo";
    image.loading = "lazy";

    const caption = document.createElement("figcaption");
    const name = document.createElement("span");
    name.textContent = photo.name || "A sunset to remember";
    const removeButton = document.createElement("button");
    removeButton.className = "remove-photo";
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.setAttribute("aria-label", `Remove ${photo.name || "sunset photo"}`);
    removeButton.addEventListener("click", async () => {
      try {
        await deletePhoto(database, photo.id);
        await refreshGallery();
        statusMessage.textContent = "Photo removed from your gallery.";
      } catch {
        statusMessage.textContent = "That photo couldn’t be removed. Please try again.";
      }
    });

    caption.append(name, removeButton);
    card.append(image, caption);
    photoGrid.append(card);
  });
}

async function refreshGallery() {
  const photos = await getPhotos(database);
  renderPhotos(photos);
}

let database;

photoInput.addEventListener("change", async () => {
  const selectedFiles = Array.from(photoInput.files || []);
  const imageFiles = selectedFiles.filter((file) => file.type.startsWith("image/"));
  const rejectedCount = selectedFiles.length - imageFiles.length;

  try {
    for (const file of imageFiles) {
      await savePhoto(database, { name: file.name, image: file });
    }
    await refreshGallery();
    statusMessage.textContent = imageFiles.length
      ? `${imageFiles.length} photo${imageFiles.length === 1 ? "" : "s"} added to your gallery.${rejectedCount ? ` ${rejectedCount} non-image file${rejectedCount === 1 ? " was" : "s were"} skipped.` : ""}`
      : rejectedCount
        ? "Please choose image files to add to your gallery."
        : "";
  } catch {
    statusMessage.textContent = "Your photos couldn’t be saved in this browser. Check available storage and try again.";
  } finally {
    photoInput.value = "";
  }
});

openGalleryDatabase()
  .then(async (openedDatabase) => {
    database = openedDatabase;
    await refreshGallery();
  })
  .catch(() => {
    statusMessage.textContent = "This browser couldn’t open local photo storage. Try opening the site in a modern browser.";
    photoInput.disabled = true;
  });
