function renderCustomEntryDeleteList(container, entries, getLabel, onDelete) {
  container.replaceChildren();
  if (!entries.length) {
    const row = document.createElement("div");
    row.className = "custom-entry-delete-row";
    const emptyMessage = document.createElement("span");
    emptyMessage.textContent = "Save an entry first to enable Delete.";
    const deleteButton = document.createElement("button");
    deleteButton.className = "button button-primary custom-entry-delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.disabled = true;
    row.append(emptyMessage, deleteButton);
    container.append(row);
    return;
  }

  entries.forEach((entry) => {
    const label = getLabel(entry);
    const row = document.createElement("div");
    row.className = "custom-entry-delete-row";
    const entryLabel = document.createElement("span");
    entryLabel.textContent = label;
    const deleteButton = document.createElement("button");
    deleteButton.className = "button button-primary custom-entry-delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${label}`);
    deleteButton.addEventListener("click", () => onDelete(entry));
    row.append(entryLabel, deleteButton);
    container.append(row);
  });
}

function formatCreatedDate(value) {
  if (typeof value !== "string" || !value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(date);
}

function appendCreatedDate(container, value) {
  const formattedDate = formatCreatedDate(value);
  if (!formattedDate) {
    return;
  }
  const dateLabel = document.createElement("p");
  dateLabel.className = "entry-created-date";
  dateLabel.textContent = `Added ${formattedDate}`;
  container.append(dateLabel);
}

function enableProjectDeleteOnCard(card, deleteButton, projectName, onDelete, onPreview) {
  deleteButton.hidden = true;
  card.tabIndex = 0;
  card.setAttribute("aria-label", `Click or press Enter to preview ${projectName} and show Delete.`);
  const toggleDeleteButton = () => {
    const isVisible = deleteButton.hidden;
    deleteButton.hidden = !isVisible;
    card.classList.toggle("delete-option-visible", isVisible);
  };
  const activateCard = () => {
    toggleDeleteButton();
    onPreview();
  };

  card.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) {
      return;
    }
    activateCard();
  });
  card.addEventListener("keydown", (event) => {
    if (event.target !== card || (event.key !== "Enter" && event.key !== " ")) {
      return;
    }
    event.preventDefault();
    activateCard();
  });
  deleteButton.addEventListener("click", onDelete);
}

function createEntryPreviewController(dialog, content, deleteButton, closeButton) {
  let deleteTarget = null;
  deleteButton.addEventListener("click", () => {
    if (!deleteTarget) {
      return;
    }
    deleteTarget.click();
    dialog.close();
  });
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    deleteTarget = null;
  });

  return (card, entryDeleteButton) => {
    const previewCard = card.cloneNode(true);
    previewCard.querySelector(".entry-card-delete-button")?.remove();
    previewCard.classList.remove("delete-option-visible", "preview-card");
    previewCard.classList.add("entry-preview-card");
    previewCard.removeAttribute("tabindex");
    previewCard.removeAttribute("aria-label");
    const heading = previewCard.querySelector("h3");
    if (heading) {
      heading.id = "entry-preview-title";
      dialog.setAttribute("aria-labelledby", heading.id);
    }
    content.replaceChildren(previewCard);
    deleteTarget = entryDeleteButton;
    deleteButton.hidden = !entryDeleteButton;
    dialog.showModal();
  };
}

function enableEntryPreviewOnCard(card, title, showPreview, deleteButton, onDelete) {
  card.classList.add("preview-card");
  card.tabIndex = 0;
  card.setAttribute("aria-label", `Click or press Enter to preview ${title}${deleteButton ? " and show Delete" : ""}.`);
  if (deleteButton) {
    deleteButton.hidden = true;
    deleteButton.addEventListener("click", onDelete);
  }

  const activateCard = () => {
    if (deleteButton) {
      const isVisible = deleteButton.hidden;
      deleteButton.hidden = !isVisible;
      card.classList.toggle("delete-option-visible", isVisible);
    }
    showPreview(card, deleteButton);
  };

  card.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) {
      return;
    }
    activateCard();
  });
  card.addEventListener("keydown", (event) => {
    if (event.target !== card || (event.key !== "Enter" && event.key !== " ")) {
      return;
    }
    event.preventDefault();
    activateCard();
  });
}

function loadHiddenEntryIds(storageKey, entryType, statusElement) {
  try {
    const savedIds = window.localStorage.getItem(storageKey);
    if (!savedIds) {
      return [];
    }
    const parsedIds = JSON.parse(savedIds);
    if (!Array.isArray(parsedIds) || parsedIds.some((id) => typeof id !== "string" || !id)) {
      throw new TypeError(`Saved hidden ${entryType} IDs must be an array of non-empty strings.`);
    }
    return parsedIds;
  } catch (error) {
    console.error(`Could not load hidden ${entryType} saved in this browser.`, error);
    statusElement.textContent = `Hidden ${entryType} choices could not be loaded. Check browser storage and try again.`;
    return [];
  }
}

function configureBuiltInEntryCards(container, selector, showPreview, storageKey, entryType, statusElement) {
  const hiddenIds = loadHiddenEntryIds(storageKey, entryType, statusElement);
  container.querySelectorAll(selector).forEach((card) => {
    const entryId = card.dataset.entryId;
    const title = card.querySelector("h3").textContent;
    card.hidden = hiddenIds.includes(entryId);
    const deleteButton = document.createElement("button");
    deleteButton.className = "button button-primary entry-card-delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${entryType}: ${title}`);
    enableEntryPreviewOnCard(card, title, showPreview, deleteButton, () => {
      if (!window.confirm(`Delete "${title}" from this browser?`)) {
        return;
      }
      if (hiddenIds.includes(entryId)) {
        return;
      }
      const nextIds = [...hiddenIds, entryId];
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(nextIds));
      } catch (error) {
        console.error(`Could not save hidden ${entryType} in this browser.`, error);
        statusElement.textContent = `Could not delete the ${entryType}. Check browser storage settings and try again.`;
        return;
      }
      hiddenIds.push(entryId);
      card.hidden = true;
      statusElement.textContent = `${entryType[0].toUpperCase()}${entryType.slice(1)} deleted from this browser.`;
    });
    card.append(deleteButton);
  });
}

const flower = document.querySelector("#flower");
    if (flower) {
    const scene = document.querySelector(".scene");
    const flowerPetals = [...flower.querySelectorAll(".flower-petal")];
    const animationButton = document.querySelector("#flower-animation");
    const flowerLabel = document.querySelector("#flower-label");
    const flowerStatus = document.querySelector("#flower-status");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const flowerNames = [
      "Python Developer",
      "Django",
      "Flask",
      "React.js",
      "AWS",
      "Data Analytics",
      "AI & Machine Learning",
      "SQL"
    ];
    let currentPetalIndex = 0;
    let isPaused = prefersReducedMotion;
    let skillRotationTimer = null;

    function selectFlowerPetal(index) {
      currentPetalIndex = index;
      flowerPetals.forEach((petal, petalIndex) => {
        petal.classList.toggle("is-selected", petalIndex === index);
      });
      flowerLabel.textContent = flowerNames[index];
    }

    function stopSkillRotation() {
      window.clearInterval(skillRotationTimer);
      skillRotationTimer = null;
    }

    function startSkillRotation() {
      if (prefersReducedMotion || isPaused || skillRotationTimer !== null) {
        return;
      }
      skillRotationTimer = window.setInterval(() => {
        selectFlowerPetal((currentPetalIndex + 1) % flowerNames.length, false);
      }, 2600);
    }

    animationButton.addEventListener("click", () => {
      if (isPaused) {
        isPaused = false;
        scene.classList.remove("is-paused");
        animationButton.setAttribute("aria-pressed", "false");
        animationButton.textContent = "Pause animation";
        flowerStatus.textContent = "Flower animation resumed";
        startSkillRotation();
      } else {
        isPaused = true;
        stopSkillRotation();
        scene.classList.add("is-paused");
        animationButton.setAttribute("aria-pressed", "true");
        animationButton.textContent = "Play animation";
        flowerStatus.textContent = "Flower animation paused";
      }
    });

    if (prefersReducedMotion) {
      scene.classList.add("is-paused");
      animationButton.hidden = true;
      flowerStatus.textContent = "Flower animation is paused to respect your reduced-motion preference";
    } else {
      startSkillRotation();
    }

    }

    const photoLightbox = document.querySelector("#photo-lightbox");
    if (photoLightbox) {
      const photoLightboxImage = document.querySelector("#photo-lightbox-image");
      const photoLightboxCaption = document.querySelector("#photo-lightbox-caption");
      const photoLightboxClose = document.querySelector("#photo-lightbox-close");
      const photoManageToggle = document.querySelector("#photo-manage-toggle");
      const photoAddButton = document.querySelector("#photo-add-button");
      const photoAddInput = document.querySelector("#photo-add-input");
      const photoResetChanges = document.querySelector("#photo-reset-changes");
      const photoManageStatus = document.querySelector("#photo-manage-status");
      const photoGrid = document.querySelector(".photo-grid");
      let recentlyDraggedPhotoId = null;
      let lastPhotoDragAt = 0;
      const photoEditDialog = document.querySelector("#photo-edit-dialog");
      const photoEditForm = document.querySelector("#photo-edit-form");
      const photoEditName = document.querySelector("#photo-edit-name");
      const photoEditCaption = document.querySelector("#photo-edit-caption");
      const photoEditCancel = document.querySelector("#photo-edit-cancel");

      if (photoManageToggle && photoAddButton && photoAddInput && photoResetChanges && photoManageStatus && photoGrid && photoEditDialog && photoEditForm && photoEditName && photoEditCaption && photoEditCancel) {
        const photoCards = [...photoGrid.querySelectorAll(".photo-card")];
        const photoStorageKey = "vamsi-portfolio-photo-edits-v1";
        const photoOrderStorageKey = "vamsi-portfolio-photo-order-v1";
        const uploadedPhotosDatabaseName = "vamsi-portfolio-uploaded-photos-v1";
        const uploadedPhotosStoreName = "photos";
        const supportedPhotoTypes = new Set(["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif"]);
        const initialPhotoDetails = new Map();
        const uploadedPhotoObjectUrls = new Set();
        let photoChanges = new Map();
        let defaultPhotoOrder = photoCards.map((card) => card.dataset.photoId);
        let editingCard = null;
        let draggedPhotoCard = null;
        let photoOrderBeforeDrag = null;
        let lastPhotoSparkAt = 0;
        let uploadedPhotosDatabasePromise;

        photoCards.forEach((card) => {
          const caption = card.querySelector(".photo-caption");
          initialPhotoDetails.set(card.dataset.photoId, {
            title: caption ? caption.querySelector("strong")?.textContent.trim() || "" : "",
            caption: caption ? caption.querySelector("span")?.textContent.trim() || "" : ""
          });
        });

        try {
          const savedChanges = window.localStorage.getItem(photoStorageKey);
          if (savedChanges) {
            const parsedChanges = JSON.parse(savedChanges);
            if (!Array.isArray(parsedChanges)) {
              throw new TypeError("Saved photo edits must be an array.");
            }
            parsedChanges.forEach((change) => {
              if (!change || typeof change.id !== "string" || !change.id || typeof change.title !== "string" || typeof change.caption !== "string" || typeof change.deleted !== "boolean") {
                throw new TypeError("A saved photo edit has an invalid format.");
              }
              photoChanges.set(change.id, { title: change.title, caption: change.caption, deleted: change.deleted });
            });
          }
        } catch (error) {
          console.error("Could not load saved photo edits.", error);
          photoManageStatus.textContent = "Saved photo edits could not be loaded. You can reset them and try again.";
        }

        function photoDetailsFor(card) {
          return photoChanges.get(card.dataset.photoId) || {
            ...initialPhotoDetails.get(card.dataset.photoId),
            deleted: false
          };
        }

        function openUploadedPhotosDatabase() {
          if (!uploadedPhotosDatabasePromise) {
            uploadedPhotosDatabasePromise = new Promise((resolve, reject) => {
              const request = window.indexedDB.open(uploadedPhotosDatabaseName, 1);
              request.onupgradeneeded = () => {
                if (!request.result.objectStoreNames.contains(uploadedPhotosStoreName)) {
                  request.result.createObjectStore(uploadedPhotosStoreName, { keyPath: "id" });
                }
              };
              request.onsuccess = () => {
                request.result.onversionchange = () => request.result.close();
                resolve(request.result);
              };
              request.onerror = () => reject(request.error || new Error("Could not open browser photo storage."));
            });
          }
          return uploadedPhotosDatabasePromise;
        }

        async function getUploadedPhotos() {
          const database = await openUploadedPhotosDatabase();
          return new Promise((resolve, reject) => {
            const request = database.transaction(uploadedPhotosStoreName, "readonly")
              .objectStore(uploadedPhotosStoreName)
              .getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error || new Error("Could not read uploaded photos."));
          });
        }

        async function storeUploadedPhoto(photo) {
          const database = await openUploadedPhotosDatabase();
          return new Promise((resolve, reject) => {
            const transaction = database.transaction(uploadedPhotosStoreName, "readwrite");
            transaction.objectStore(uploadedPhotosStoreName).put(photo);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error || new Error("Could not save this photo in browser storage."));
            transaction.onabort = () => reject(transaction.error || new Error("Saving this photo was interrupted."));
          });
        }

        function createUploadedPhotoCard(photo) {
          const card = document.createElement("figure");
          card.className = "photo-card";
          card.dataset.photoId = photo.id;
          card.draggable = true;

          const openButton = document.createElement("button");
          openButton.className = "photo-open";
          openButton.type = "button";

          const image = document.createElement("img");
          image.src = photo.url || URL.createObjectURL(photo.blob);
          image.alt = photo.title || "Photo added in this browser";
          image.loading = "lazy";
          image.decoding = "async";
          if (!photo.url) {
            uploadedPhotoObjectUrls.add(image.src);
          }
          openButton.append(image);

          const caption = document.createElement("figcaption");
          caption.className = "photo-caption";
          card.append(openButton, caption);
          return card;
        }

        function addPhotoManagementControls(card) {
          const controls = document.createElement("div");
          controls.className = "photo-manage-controls";
          controls.hidden = photoManageToggle.getAttribute("aria-pressed") !== "true";

          const moveUpButton = document.createElement("button");
          moveUpButton.className = "button photo-order-button";
          moveUpButton.type = "button";
          moveUpButton.textContent = "Move up";
          moveUpButton.setAttribute("aria-label", `Move photo up: ${card.querySelector("img").alt}`);
          moveUpButton.addEventListener("click", () => movePhotoCard(card, -1));

          const moveDownButton = document.createElement("button");
          moveDownButton.className = "button photo-order-button";
          moveDownButton.type = "button";
          moveDownButton.textContent = "Move down";
          moveDownButton.setAttribute("aria-label", `Move photo down: ${card.querySelector("img").alt}`);
          moveDownButton.addEventListener("click", () => movePhotoCard(card, 1));

          const editButton = document.createElement("button");
          editButton.className = "button";
          editButton.type = "button";
          editButton.textContent = "Edit details";
          editButton.setAttribute("aria-label", `Edit photo title and caption: ${card.querySelector("img").alt}`);
          editButton.addEventListener("click", () => {
            const details = photoDetailsFor(card);
            editingCard = card;
            photoEditName.value = details.title;
            photoEditCaption.value = details.caption;
            photoEditDialog.showModal();
            photoEditName.focus();
          });

          const deleteButton = document.createElement("button");
          deleteButton.className = "button photo-delete-button";
          deleteButton.type = "button";
          deleteButton.textContent = "Delete photo";
          deleteButton.setAttribute("aria-label", `Delete photo: ${card.querySelector("img").alt}`);
          deleteButton.addEventListener("click", () => {
            if (!window.confirm("Hide this photo in this browser? The original image file is unchanged.")) {
              return;
            }
            const details = photoDetailsFor(card);
            const nextChanges = new Map(photoChanges);
            nextChanges.set(card.dataset.photoId, { ...details, deleted: true });
            savePhotoChanges(nextChanges, "Photo hidden in this browser. The original image file is unchanged.");
          });

          controls.append(moveUpButton, moveDownButton, editButton, deleteButton);
          card.append(controls);
        }

        function updatePhotoOrderButtons() {
          const visibleCards = [...photoGrid.querySelectorAll(".photo-card:not([hidden])")];
          visibleCards.forEach((card, index) => {
            const buttons = card.querySelectorAll(".photo-order-button");
            buttons[0].disabled = index === 0;
            buttons[1].disabled = index === visibleCards.length - 1;
          });
        }

        function createPhotoSparkBurst(card) {
          const cardBounds = card.getBoundingClientRect();
          const centerX = Math.min(Math.max(cardBounds.left + cardBounds.width / 2, 80), window.innerWidth - 80);
          const centerY = Math.min(Math.max(cardBounds.top + cardBounds.height / 2, 80), window.innerHeight - 80);
          const bursts = [
            { x: centerX, y: centerY },
            { x: centerX - 58, y: centerY + 28 },
            { x: centerX + 58, y: centerY + 28 }
          ];
          const particlesPerBurst = 24;
          const fireworks = document.createElement("div");
          fireworks.className = "photo-fireworks";
          fireworks.setAttribute("aria-hidden", "true");

          bursts.forEach((burst, burstIndex) => {
            const ring = document.createElement("span");
            ring.className = "photo-firework-ring";
            ring.style.setProperty("--x", `${burst.x}px`);
            ring.style.setProperty("--y", `${burst.y}px`);
            ring.style.setProperty("--hue", `${burstIndex * 120}`);
            ring.style.animationDelay = `${burstIndex * 130}ms`;
            fireworks.append(ring);

            for (let index = 0; index < particlesPerBurst; index += 1) {
              const angle = (index / particlesPerBurst) * Math.PI * 2;
              const distance = 100 + (index % 6) * 20;
              const particle = document.createElement("span");
              particle.className = "photo-firework-particle";
              particle.style.setProperty("--x", `${burst.x}px`);
              particle.style.setProperty("--y", `${burst.y}px`);
              particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
              particle.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
              particle.style.setProperty("--hue", `${Math.round((index / particlesPerBurst) * 360)}`);
              particle.style.animationDelay = `${burstIndex * 130}ms`;
              fireworks.append(particle);
            }
          });

          [
            { dx: -175, dy: -145, midX: -85, midY: -82, turn: -24, hue: "0deg", delay: 0 },
            { dx: 180, dy: -118, midX: 92, midY: -68, turn: 28, hue: "95deg", delay: 160 }
          ].forEach((flight) => {
            const dragon = document.createElement("span");
            dragon.className = "photo-firework-dragon";
            dragon.textContent = "🐉";
            dragon.style.setProperty("--x", `${centerX}px`);
            dragon.style.setProperty("--y", `${centerY}px`);
            dragon.style.setProperty("--dragon-dx", `${flight.dx}px`);
            dragon.style.setProperty("--dragon-dy", `${flight.dy}px`);
            dragon.style.setProperty("--dragon-mid-x", `${flight.midX}px`);
            dragon.style.setProperty("--dragon-mid-y", `${flight.midY}px`);
            dragon.style.setProperty("--dragon-turn", `${flight.turn}deg`);
            dragon.style.setProperty("--dragon-hue", flight.hue);
            dragon.style.animationDelay = `${flight.delay}ms`;
            fireworks.append(dragon);
          });

          document.body.append(fireworks);
          window.setTimeout(() => fireworks.remove(), 2300);
        }

        function animatePhotoGridReorder(reorder, movedCard) {
          const cards = [...photoGrid.querySelectorAll(".photo-card")];
          const previousOrder = cards.map((card) => card.dataset.photoId);
          const previousPositions = new Map(cards.map((card) => [card, card.getBoundingClientRect()]));
          reorder();
          const currentOrder = [...photoGrid.querySelectorAll(".photo-card")].map((card) => card.dataset.photoId);
          const orderChanged = currentOrder.some((id, index) => id !== previousOrder[index]);
          if (!orderChanged) {
            return;
          }
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
          }

          if (movedCard && Date.now() - lastPhotoSparkAt > 450) {
            createPhotoSparkBurst(movedCard);
            lastPhotoSparkAt = Date.now();
          }

          cards.forEach((card) => {
            const previous = previousPositions.get(card);
            const current = card.getBoundingClientRect();
            const offsetX = previous.left - current.left;
            const offsetY = previous.top - current.top;
            if (Math.abs(offsetX) < 1 && Math.abs(offsetY) < 1) {
              return;
            }
            const turn = offsetX < 0 ? -5 : offsetX > 0 ? 5 : 0;
            card.animate([
              { transform: `translate3d(${offsetX}px, ${offsetY}px, 0) rotateY(${turn}deg) scale(.96)` },
              { transform: "translate3d(0, 0, 0) rotateY(0deg) scale(1)" }
            ], {
              duration: 360,
              easing: "cubic-bezier(.2, .75, .25, 1)"
            });
          });
        }

        function applyPhotoOrder(order) {
          const cards = [...photoGrid.querySelectorAll(".photo-card")];
          const cardsById = new Map(cards.map((card) => [card.dataset.photoId, card]));
          const orderedCards = order.map((id) => cardsById.get(id)).filter(Boolean);
          const orderedIds = new Set(orderedCards.map((card) => card.dataset.photoId));
          cards.filter((card) => !orderedIds.has(card.dataset.photoId)).forEach((card) => orderedCards.push(card));
          orderedCards.forEach((card) => photoGrid.append(card));
          updatePhotoOrderButtons();
        }

        function savePhotoOrder() {
          try {
            window.localStorage.setItem(
              photoOrderStorageKey,
              JSON.stringify([...photoGrid.querySelectorAll(".photo-card")].map((card) => card.dataset.photoId))
            );
            return true;
          } catch (error) {
            console.error("Could not save photo order in this browser.", error);
            photoManageStatus.textContent = "Could not save the photo order in this browser. Check browser storage settings and try again.";
            return false;
          }
        }

        function movePhotoCard(card, direction) {
          const visibleCards = [...photoGrid.querySelectorAll(".photo-card:not([hidden])")];
          const currentIndex = visibleCards.indexOf(card);
          const targetCard = visibleCards[currentIndex + direction];
          if (!targetCard) {
            return;
          }

          const previousOrder = [...photoGrid.querySelectorAll(".photo-card")].map((item) => item.dataset.photoId);
          animatePhotoGridReorder(() => {
            if (direction < 0) {
              photoGrid.insertBefore(card, targetCard);
            } else {
              photoGrid.insertBefore(targetCard, card);
            }
          }, card);

          if (!savePhotoOrder()) {
            applyPhotoOrder(previousOrder);
            return;
          }
          updatePhotoOrderButtons();
          photoManageStatus.textContent = `Photo moved ${direction < 0 ? "up" : "down"}. Gallery order saved in this browser.`;
        }

        photoGrid.addEventListener("dragstart", (event) => {
          if (!(event.target instanceof Element) || event.target.closest(".photo-manage-controls button")) {
            event.preventDefault();
            return;
          }
          const card = event.target.closest(".photo-card[draggable='true']");
          if (!card) {
            event.preventDefault();
            return;
          }
          draggedPhotoCard = card;
          photoOrderBeforeDrag = [...photoGrid.querySelectorAll(".photo-card")].map((item) => item.dataset.photoId);
          card.classList.add("is-dragging");
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", card.dataset.photoId);
        });

        photoGrid.addEventListener("dragover", (event) => {
          if (!draggedPhotoCard || !(event.target instanceof Element)) {
            return;
          }
          const targetCard = event.target.closest(".photo-card");
          if (!targetCard || targetCard === draggedPhotoCard || targetCard.hidden) {
            return;
          }
          event.preventDefault();
          const bounds = targetCard.getBoundingClientRect();
          const afterTarget = event.clientY > bounds.top + bounds.height / 2
            || (Math.abs(event.clientY - (bounds.top + bounds.height / 2)) < bounds.height / 2
              && event.clientX > bounds.left + bounds.width / 2);
          animatePhotoGridReorder(() => {
            photoGrid.insertBefore(draggedPhotoCard, afterTarget ? targetCard.nextSibling : targetCard);
          }, draggedPhotoCard);
        });

        photoGrid.addEventListener("dragend", () => {
          if (!draggedPhotoCard) {
            return;
          }
          draggedPhotoCard.classList.remove("is-dragging");
          const currentOrder = [...photoGrid.querySelectorAll(".photo-card")].map((card) => card.dataset.photoId);
          const moved = currentOrder.some((id, index) => id !== photoOrderBeforeDrag[index]);
          const draggedPhotoId = draggedPhotoCard.dataset.photoId;
          draggedPhotoCard = null;
          if (moved) {
            recentlyDraggedPhotoId = draggedPhotoId;
            lastPhotoDragAt = Date.now();
            if (savePhotoOrder()) {
              photoManageStatus.textContent = "Photo moved to its new position. Gallery order saved in this browser.";
            } else {
              applyPhotoOrder(photoOrderBeforeDrag);
            }
          }
          photoOrderBeforeDrag = null;
          updatePhotoOrderButtons();
        });

        function restoreSavedPhotoOrder() {
          try {
            const savedOrder = window.localStorage.getItem(photoOrderStorageKey);
            if (savedOrder) {
              const parsedOrder = JSON.parse(savedOrder);
              if (!Array.isArray(parsedOrder) || parsedOrder.some((id) => typeof id !== "string")) {
                throw new TypeError("Saved photo order must be an array of photo IDs.");
              }
              applyPhotoOrder(parsedOrder);
            } else {
              applyPhotoOrder(defaultPhotoOrder);
            }
          } catch (error) {
            console.error("Could not load saved photo order.", error);
            photoManageStatus.textContent = "Saved photo order could not be loaded. Use Reset changes to restore the gallery.";
            applyPhotoOrder(defaultPhotoOrder);
          }
        }

        async function loadUploadedPhotos() {
          try {
            let uploadedPhotos = [];
            try {
              const response = await fetch("/api/photos", { cache: "no-store" });
              if (response.ok) {
                uploadedPhotos = await response.json();
              }
            } catch (error) {
              console.error("Could not load server-saved photos.", error);
            }

            if (!uploadedPhotos.length) {
              uploadedPhotos = await getUploadedPhotos();
            }
            uploadedPhotos.sort((first, second) => first.createdAt - second.createdAt);
            uploadedPhotos.forEach((photo) => {
              if (!photo || typeof photo.id !== "string" || (!photo.url && !(photo.blob instanceof Blob)) || typeof photo.title !== "string" || typeof photo.caption !== "string" || typeof photo.createdAt !== "number") {
                throw new TypeError("A saved uploaded photo has an invalid format.");
              }
              initialPhotoDetails.set(photo.id, { title: photo.title, caption: photo.caption });
              const card = createUploadedPhotoCard(photo);
              photoGrid.append(card);
              renderPhotoCard(card);
              addPhotoManagementControls(card);
            });
          } catch (error) {
            console.error("Could not load saved photos.", error);
            photoManageStatus.textContent = "Saved photos could not be loaded. Check server and browser storage, then reload.";
          }
          defaultPhotoOrder = [...photoGrid.querySelectorAll(".photo-card")].map((card) => card.dataset.photoId);
          restoreSavedPhotoOrder();
        }

        function renderPhotoCard(card) {
          const details = photoDetailsFor(card);
          card.hidden = details.deleted;
          let caption = card.querySelector(".photo-caption");
          if (details.title || details.caption) {
            if (!caption) {
              caption = document.createElement("figcaption");
              caption.className = "photo-caption";
              card.insertBefore(caption, card.querySelector(".photo-manage-controls"));
            }
            caption.replaceChildren();
            if (details.title) {
              const title = document.createElement("strong");
              title.textContent = details.title;
              caption.append(title);
            }
            if (details.caption) {
              const text = document.createElement("span");
              text.textContent = details.caption;
              caption.append(text);
            }
          } else if (caption) {
            caption.remove();
          }
        }

        function savePhotoChanges(nextChanges, successMessage) {
          const serialized = [...nextChanges.entries()].map(([id, details]) => ({ id, ...details }));
          try {
            window.localStorage.setItem(photoStorageKey, JSON.stringify(serialized));
          } catch (error) {
            console.error("Could not save photo edits in this browser.", error);
            photoManageStatus.textContent = "Could not save changes in this browser. Check browser storage settings and try again.";
            return false;
          }
          photoChanges = nextChanges;
          photoGrid.querySelectorAll(".photo-card").forEach(renderPhotoCard);
          photoManageStatus.textContent = successMessage;
          return true;
        }

        photoCards.forEach((card) => {
          card.draggable = true;
          card.querySelectorAll("img").forEach((image) => {
            image.draggable = false;
          });
          renderPhotoCard(card);
          addPhotoManagementControls(card);
        });

        photoManageToggle.addEventListener("click", () => {
          const managing = photoManageToggle.getAttribute("aria-pressed") !== "true";
          photoManageToggle.setAttribute("aria-pressed", String(managing));
          photoManageToggle.textContent = managing ? "Done managing" : "Manage photos";
          photoResetChanges.hidden = !managing;
          photoGrid.querySelectorAll(".photo-card").forEach((card) => {
            const controls = card.querySelector(".photo-manage-controls");
            if (controls) {
              controls.hidden = !managing;
            }
          });
          updatePhotoOrderButtons();
          photoManageStatus.textContent = managing
            ? "Drag photos into place or use Move up/down. Edit details and hide photos here too; changes are saved in this browser."
            : "Photo order, edits, and hidden-photo choices are saved only in this browser.";
        });

        photoAddButton.addEventListener("click", () => photoAddInput.click());
        photoAddInput.addEventListener("change", async () => {
          const files = [...photoAddInput.files];
          if (!files.length) {
            return;
          }

          let addedCount = 0;
          const failedFiles = [];
          photoManageStatus.textContent = `Uploading ${files.length} photo${files.length === 1 ? "" : "s"} permanently...`;

          for (const file of files) {
            if (!supportedPhotoTypes.has(file.type)) {
              failedFiles.push(file.name);
              continue;
            }

            try {
              const formData = new FormData();
              formData.append("photo", file);
              const response = await fetch("/api/photos/upload", {
                method: "POST",
                body: formData
              });
              let photo;
              if (response.ok) {
                const result = await response.json();
                photo = result.photos?.[0];
              } else {
                const fallbackPhoto = {
                  id: `uploaded-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                  title: file.name.replace(/\.[^.]+$/, "") || file.name,
                  caption: "",
                  blob: file.slice(0, file.size, file.type),
                  createdAt: Date.now()
                };
                await storeUploadedPhoto(fallbackPhoto);
                photo = fallbackPhoto;
              }
              if (!photo) {
                throw new Error("The server did not return the uploaded photo.");
              }
              initialPhotoDetails.set(photo.id, { title: photo.title, caption: photo.caption });
              const card = createUploadedPhotoCard(photo);
              photoGrid.append(card);
              renderPhotoCard(card);
              addPhotoManagementControls(card);
              card.querySelector("img").draggable = false;
              defaultPhotoOrder.push(photo.id);
              restoreSavedPhotoOrder();
              addedCount += 1;
            } catch (error) {
              console.error(`Could not save uploaded photo "${file.name}".`, error);
              failedFiles.push(file.name);
            }
          }

          photoAddInput.value = "";
          if (failedFiles.length) {
            photoManageStatus.textContent = `${addedCount} photo${addedCount === 1 ? "" : "s"} added. Could not add: ${failedFiles.join(", ")}. Use JPG, PNG, GIF, WebP, or AVIF images and check browser storage.`;
          } else {
            photoManageStatus.textContent = `${addedCount} photo${addedCount === 1 ? "" : "s"} uploaded. Gallery order is saved in this browser.`;
          }
        });

        photoEditForm.addEventListener("submit", (event) => {
          event.preventDefault();
          if (!editingCard) {
            return;
          }
          const details = photoDetailsFor(editingCard);
          const nextChanges = new Map(photoChanges);
          nextChanges.set(editingCard.dataset.photoId, {
            title: photoEditName.value.trim(),
            caption: photoEditCaption.value.trim(),
            deleted: details.deleted
          });
          if (savePhotoChanges(nextChanges, "Photo details saved in this browser.")) {
            photoEditDialog.close();
          }
        });

        photoEditCancel.addEventListener("click", () => photoEditDialog.close());
        photoEditDialog.addEventListener("close", () => {
          editingCard = null;
          photoEditForm.reset();
        });

        photoResetChanges.addEventListener("click", () => {
          if (!window.confirm("Reset all photo changes in this browser and restore the original gallery?")) {
            return;
          }
          try {
            window.localStorage.removeItem(photoStorageKey);
            window.localStorage.removeItem(photoOrderStorageKey);
          } catch (error) {
            console.error("Could not reset saved photo edits.", error);
            photoManageStatus.textContent = "Could not reset changes in this browser. Check browser storage settings and try again.";
            return;
          }
          photoChanges = new Map();
          photoGrid.querySelectorAll(".photo-card").forEach(renderPhotoCard);
          applyPhotoOrder(defaultPhotoOrder);
          photoManageStatus.textContent = "Photo changes reset. The original gallery is restored.";
        });

        loadUploadedPhotos();
        window.addEventListener("beforeunload", () => {
          uploadedPhotoObjectUrls.forEach((url) => URL.revokeObjectURL(url));
        });
      }

      if (photoGrid) {
        photoGrid.addEventListener("click", (event) => {
          const button = event.target instanceof Element ? event.target.closest(".photo-open") : null;
          if (!button) {
            return;
          }
          const card = button.closest(".photo-card");
          if (card?.dataset.photoId === recentlyDraggedPhotoId && Date.now() - lastPhotoDragAt < 500) {
            recentlyDraggedPhotoId = null;
            return;
          }
          const thumbnail = button.querySelector("img");
          const caption = button.closest("figure").querySelector("figcaption");
          photoLightboxImage.src = thumbnail.currentSrc || thumbnail.src;
          photoLightboxImage.alt = thumbnail.alt;
          photoLightboxCaption.textContent = caption ? caption.innerText.trim() : thumbnail.alt;
          photoLightbox.showModal();
        });
      }

      photoLightboxClose.addEventListener("click", () => photoLightbox.close());
      photoLightbox.addEventListener("click", (event) => {
        if (event.target === photoLightbox) {
          photoLightbox.close();
        }
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && photoLightbox.open) {
          photoLightbox.close();
        }
      });
    }

    const profilePhotoPanel = document.querySelector("#about-photo-panel");
    if (profilePhotoPanel) {
      const profilePhotoPreview = document.querySelector("#profile-photo-preview");
      const profilePhotoStatus = document.querySelector("#about-photo-status");
      const aboutCards = document.querySelectorAll("#about .about-photo-trigger");
      const showProfilePhotoButton = document.querySelector("#show-profile-photo");

      function showProfilePhoto() {
        if (profilePhotoPanel.hidden) {
          profilePhotoPanel.hidden = false;
          aboutCards.forEach((card) => card.setAttribute("aria-expanded", "true"));
          showProfilePhotoButton.setAttribute("aria-expanded", "true");
          showProfilePhotoButton.textContent = "Photo and profile shown";
          profilePhotoStatus.textContent = "Profile photo shown below the About information";
        }
      }

      showProfilePhotoButton.addEventListener("click", showProfilePhoto);
      aboutCards.forEach((card) => {
        card.addEventListener("click", showProfilePhoto);
        card.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            showProfilePhoto();
          }
        });
      });
      if (window.location.hash === "#about") showProfilePhoto();
    }

    const projectAddButton = document.querySelector("#project-add-button");
    const projectAddDialog = document.querySelector("#project-add-dialog");
    const projectAddForm = document.querySelector("#project-add-form");
    const projectGrid = document.querySelector("#project-grid");
    const projectDeleteList = document.querySelector("#project-delete-list");
    const projectAddStatus = document.querySelector("#project-add-status");
    const projectAddFormStatus = document.querySelector("#project-add-form-status");
    const projectPreviewDialog = document.querySelector("#project-preview-dialog");
    const projectPreviewContent = document.querySelector("#project-preview-content");
    const projectPreviewDeleteButton = document.querySelector("#project-preview-delete");
    const projectPreviewCloseButton = document.querySelector("#project-preview-close");

    if (projectAddButton && projectAddDialog && projectAddForm && projectGrid && projectDeleteList && projectAddStatus && projectAddFormStatus && projectPreviewDialog && projectPreviewContent && projectPreviewDeleteButton && projectPreviewCloseButton) {
      const projectStorageKey = "vamsi-portfolio-custom-projects-v1";
      const hiddenProjectStorageKey = "vamsi-portfolio-hidden-featured-projects-v1";
      const projectName = document.querySelector("#project-add-name");
      const projectCategory = document.querySelector("#project-add-category");
      const projectDescription = document.querySelector("#project-add-description");
      const projectTechnologies = document.querySelector("#project-add-technologies");
      const projectUrl = document.querySelector("#project-add-url");
      const projectAddCancel = document.querySelector("#project-add-cancel");
      let customProjects = [];
      let hiddenFeaturedProjectIds = [];
      let projectPreviewDeleteTarget = null;

      function showProjectPreview(card, deleteButton) {
        const previewCard = card.cloneNode(true);
        previewCard.querySelector(".project-card-delete-button")?.remove();
        previewCard.classList.remove("delete-option-visible");
        previewCard.classList.add("project-preview-card");
        previewCard.removeAttribute("tabindex");
        previewCard.removeAttribute("aria-label");
        const previewTitle = previewCard.querySelector("h3");
        previewTitle.id = "project-preview-title";
        projectPreviewContent.replaceChildren(previewCard);
        projectPreviewDialog.setAttribute("aria-labelledby", "project-preview-title");
        projectPreviewDeleteTarget = deleteButton;
        projectPreviewDeleteButton.hidden = !deleteButton;
        projectPreviewDialog.showModal();
      }

      projectPreviewDeleteButton.addEventListener("click", () => {
        if (!projectPreviewDeleteTarget) {
          return;
        }
        projectPreviewDeleteTarget.click();
        projectPreviewDialog.close();
      });
      projectPreviewCloseButton.addEventListener("click", () => projectPreviewDialog.close());
      projectPreviewDialog.addEventListener("close", () => {
        projectPreviewDeleteTarget = null;
      });

      function normalizeProjectUrl(value) {
        const address = value.trim();
        if (!address) {
          return "";
        }
        try {
          const parsed = new URL(address);
          if ((parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname) {
            return parsed.href;
          }
        } catch {
          return null;
        }
        return null;
      }

      function loadCustomProjects() {
        try {
          const savedProjects = window.localStorage.getItem(projectStorageKey);
          if (!savedProjects) {
            return [];
          }
          const parsedProjects = JSON.parse(savedProjects);
          if (!Array.isArray(parsedProjects)) {
            throw new TypeError("Saved custom projects must be an array.");
          }
          parsedProjects.forEach((project) => {
            if (
              !project
              || typeof project.id !== "string"
              || !project.id
              || typeof project.name !== "string"
              || !project.name.trim()
              || typeof project.category !== "string"
              || typeof project.description !== "string"
              || !project.description.trim()
              || !Array.isArray(project.technologies)
              || project.technologies.some((technology) => typeof technology !== "string")
              || typeof project.url !== "string"
              || (project.url && !normalizeProjectUrl(project.url))
              || (project.createdAt !== undefined && (typeof project.createdAt !== "string" || Number.isNaN(Date.parse(project.createdAt))))
            ) {
              throw new TypeError("A saved custom project has an invalid format.");
            }
          });
          return parsedProjects;
        } catch (error) {
          console.error("Could not load custom projects saved in this browser.", error);
          projectAddStatus.textContent = "Saved projects could not be loaded. Check browser storage and try again.";
          return [];
        }
      }

      function loadHiddenFeaturedProjectIds() {
        try {
          const savedIds = window.localStorage.getItem(hiddenProjectStorageKey);
          if (!savedIds) {
            return [];
          }
          const parsedIds = JSON.parse(savedIds);
          if (!Array.isArray(parsedIds) || parsedIds.some((id) => typeof id !== "string" || !id)) {
            throw new TypeError("Saved hidden project IDs must be an array of non-empty strings.");
          }
          return parsedIds;
        } catch (error) {
          console.error("Could not load hidden featured projects saved in this browser.", error);
          projectAddStatus.textContent = "Hidden project choices could not be loaded. Check browser storage and try again.";
          return [];
        }
      }

      function renderHiddenFeaturedProjects() {
        projectGrid.querySelectorAll(".project-card[data-project-id]").forEach((card) => {
          card.hidden = hiddenFeaturedProjectIds.includes(card.dataset.projectId);
        });
      }

      function saveHiddenFeaturedProjectIds(nextIds) {
        try {
          window.localStorage.setItem(hiddenProjectStorageKey, JSON.stringify(nextIds));
        } catch (error) {
          console.error("Could not save hidden featured projects in this browser.", error);
          projectAddStatus.textContent = "Could not delete the featured project. Check browser storage settings and try again.";
          return false;
        }
        hiddenFeaturedProjectIds = nextIds;
        renderHiddenFeaturedProjects();
        projectAddStatus.textContent = "Featured project deleted from this browser.";
        return true;
      }

      function configureFeaturedProjectCards() {
        projectGrid.querySelectorAll(".project-card[data-project-id]").forEach((card) => {
          const projectId = card.dataset.projectId;
          const projectName = card.querySelector("h3").textContent;
          const deleteButton = card.querySelector(".project-card-delete-button");
          enableProjectDeleteOnCard(card, deleteButton, projectName, () => {
            if (!window.confirm(`Delete "${projectName}" from this browser?`)) {
              return;
            }
            if (!hiddenFeaturedProjectIds.includes(projectId)) {
              saveHiddenFeaturedProjectIds([...hiddenFeaturedProjectIds, projectId]);
            }
          }, () => showProjectPreview(card, deleteButton));
        });
        renderHiddenFeaturedProjects();
      }

      function deleteCustomProject(project) {
        if (!window.confirm(`Delete "${project.name}" from this browser?`)) {
          return;
        }
        const nextProjects = customProjects.filter((item) => item.id !== project.id);
        saveCustomProjects(nextProjects, "Project deleted from this browser.");
      }

      function renderCustomProjects() {
        projectGrid.querySelectorAll(".custom-project-card").forEach((card) => card.remove());
        customProjects.forEach((project) => {
          const card = document.createElement("article");
          card.className = "card project-card custom-project-card";

          const category = document.createElement("span");
          category.className = "project-kind";
          category.textContent = project.category || "Personal project";

          const title = document.createElement("h3");
          title.textContent = project.name;

          const description = document.createElement("p");
          description.textContent = project.description;
          card.append(category, title, description);
          appendCreatedDate(card, project.createdAt);

          if (project.technologies.length) {
            const stack = document.createElement("div");
            stack.className = "stack";
            const stackTitle = document.createElement("strong");
            stackTitle.textContent = "Tech stack";
            const tags = document.createElement("div");
            tags.className = "tags";
            project.technologies.forEach((technology) => {
              const tag = document.createElement("span");
              tag.textContent = technology;
              tags.append(tag);
            });
            stack.append(stackTitle, tags);
            card.append(stack);
          }

          if (project.url) {
            const link = document.createElement("a");
            link.className = "project-link";
            link.href = normalizeProjectUrl(project.url);
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.append(document.createTextNode("View project "));
            const externalIndicator = document.createElement("span");
            externalIndicator.setAttribute("aria-hidden", "true");
            externalIndicator.textContent = "↗";
            link.append(externalIndicator);
            card.append(link);
          }

          const deleteButton = document.createElement("button");
          deleteButton.className = "button button-primary custom-entry-delete-button project-card-delete-button";
          deleteButton.type = "button";
          deleteButton.textContent = "Delete";
          deleteButton.setAttribute("aria-label", `Delete project: ${project.name}`);
          enableProjectDeleteOnCard(card, deleteButton, project.name, () => deleteCustomProject(project), () => showProjectPreview(card, deleteButton));
          card.append(deleteButton);
          projectGrid.append(card);
        });
        renderCustomEntryDeleteList(projectDeleteList, customProjects, (project) => project.name, deleteCustomProject);
      }

      function saveCustomProjects(nextProjects, successMessage) {
        try {
          window.localStorage.setItem(projectStorageKey, JSON.stringify(nextProjects));
        } catch (error) {
          console.error("Could not save custom projects in this browser.", error);
          projectAddFormStatus.textContent = "Could not save the project. Check browser storage settings and try again.";
          return false;
        }
        customProjects = nextProjects;
        renderCustomProjects();
        projectAddStatus.textContent = successMessage;
        projectAddFormStatus.textContent = successMessage;
        return true;
      }

      hiddenFeaturedProjectIds = loadHiddenFeaturedProjectIds();
      configureFeaturedProjectCards();
      customProjects = loadCustomProjects();
      renderCustomProjects();

      projectAddButton.addEventListener("click", () => {
        projectAddDialog.showModal();
        projectName.focus();
      });

      projectAddForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const name = projectName.value.trim();
        const category = projectCategory.value.trim() || "Personal project";
        const description = projectDescription.value.trim();
        const technologies = projectTechnologies.value.split(",").map((technology) => technology.trim()).filter(Boolean);
        const url = normalizeProjectUrl(projectUrl.value);
        if (!name || !description) {
          projectAddFormStatus.textContent = "Enter a project name and description.";
          return;
        }
        if (url === null) {
          projectAddFormStatus.textContent = "Enter a valid HTTP or HTTPS project link.";
          projectUrl.focus();
          return;
        }

        const nextProjects = [...customProjects, {
          id: `project-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          name,
          category,
          description,
          technologies,
          url,
          createdAt: new Date().toISOString()
        }];
        if (saveCustomProjects(nextProjects, "Project added and saved only in this browser.")) {
          projectAddForm.reset();
        }
      });

      projectAddCancel.addEventListener("click", () => projectAddDialog.close());
      projectAddDialog.addEventListener("close", () => {
        projectAddForm.reset();
        projectAddFormStatus.textContent = "";
      });
    }

    const internshipAddButton = document.querySelector("#internship-add-button");
    const internshipAddDialog = document.querySelector("#internship-add-dialog");
    const internshipAddForm = document.querySelector("#internship-add-form");
    const internshipList = document.querySelector("#internship-list");
    const internshipDeleteList = document.querySelector("#internship-delete-list");
    const internshipAddStatus = document.querySelector("#internship-add-status");
    const internshipAddFormStatus = document.querySelector("#internship-add-form-status");
    const internshipPreviewDialog = document.querySelector("#internship-preview-dialog");
    const internshipPreviewContent = document.querySelector("#internship-preview-content");
    const internshipPreviewDeleteButton = document.querySelector("#internship-preview-delete");
    const internshipPreviewCloseButton = document.querySelector("#internship-preview-close");

    if (internshipAddButton && internshipAddDialog && internshipAddForm && internshipList && internshipDeleteList && internshipAddStatus && internshipAddFormStatus && internshipPreviewDialog && internshipPreviewContent && internshipPreviewDeleteButton && internshipPreviewCloseButton) {
      const internshipStorageKey = "vamsi-portfolio-custom-internships-v1";
      const internshipRole = document.querySelector("#internship-add-role");
      const internshipCompany = document.querySelector("#internship-add-company");
      const internshipPeriod = document.querySelector("#internship-add-period");
      const internshipDescription = document.querySelector("#internship-add-description");
      const internshipAddCancel = document.querySelector("#internship-add-cancel");
      const showInternshipPreview = createEntryPreviewController(internshipPreviewDialog, internshipPreviewContent, internshipPreviewDeleteButton, internshipPreviewCloseButton);
      let customInternships = [];

      configureBuiltInEntryCards(internshipList, ".experience-card:not(.custom-internship-card)", showInternshipPreview, "vamsi-portfolio-hidden-internships-v1", "internship", internshipAddStatus);

      function loadCustomInternships() {
        try {
          const savedInternships = window.localStorage.getItem(internshipStorageKey);
          if (!savedInternships) {
            return [];
          }
          const parsedInternships = JSON.parse(savedInternships);
          if (!Array.isArray(parsedInternships)) {
            throw new TypeError("Saved custom internships must be an array.");
          }
          parsedInternships.forEach((internship) => {
            if (
              !internship
              || typeof internship.id !== "string"
              || !internship.id
              || typeof internship.role !== "string"
              || !internship.role.trim()
              || typeof internship.company !== "string"
              || !internship.company.trim()
              || typeof internship.period !== "string"
              || !internship.period.trim()
              || typeof internship.description !== "string"
              || !internship.description.trim()
              || (internship.createdAt !== undefined && (typeof internship.createdAt !== "string" || Number.isNaN(Date.parse(internship.createdAt))))
            ) {
              throw new TypeError("A saved custom internship has an invalid format.");
            }
          });
          return parsedInternships;
        } catch (error) {
          console.error("Could not load internships saved in this browser.", error);
          internshipAddStatus.textContent = "Saved internships could not be loaded. Check browser storage and try again.";
          return [];
        }
      }

      function deleteCustomInternship(internship) {
        if (!window.confirm(`Delete "${internship.role}" at "${internship.company}" from this browser?`)) {
          return;
        }
        const nextInternships = customInternships.filter((item) => item.id !== internship.id);
        saveCustomInternships(nextInternships, "Internship deleted from this browser.");
      }

      function renderCustomInternships() {
        internshipList.querySelectorAll(".custom-internship-card").forEach((card) => card.remove());
        const firstExistingInternship = internshipList.querySelector(".experience-card:not(.custom-internship-card)");
        customInternships.forEach((internship) => {
          const card = document.createElement("article");
          card.className = "card experience-card custom-internship-card";

          const period = document.createElement("div");
          period.className = "experience-date";
          period.textContent = internship.period;

          const details = document.createElement("div");
          const role = document.createElement("h3");
          role.className = "experience-title";
          role.textContent = internship.role;
          const company = document.createElement("p");
          company.className = "experience-company";
          company.textContent = internship.company;
          const description = document.createElement("p");
          description.textContent = internship.description;
          details.append(role, company, description);
          appendCreatedDate(details, internship.createdAt);
          card.append(period, details);
          const deleteButton = document.createElement("button");
          deleteButton.className = "button button-primary entry-card-delete-button";
          deleteButton.type = "button";
          deleteButton.textContent = "Delete";
          deleteButton.setAttribute("aria-label", `Delete internship: ${internship.role}`);
          enableEntryPreviewOnCard(card, `${internship.role} at ${internship.company}`, showInternshipPreview, deleteButton, () => deleteCustomInternship(internship));
          card.append(deleteButton);
          internshipList.insertBefore(card, firstExistingInternship);
        });
        renderCustomEntryDeleteList(internshipDeleteList, customInternships, (internship) => `${internship.role} at ${internship.company}`, deleteCustomInternship);
      }

      function saveCustomInternships(nextInternships, successMessage) {
        try {
          window.localStorage.setItem(internshipStorageKey, JSON.stringify(nextInternships));
        } catch (error) {
          console.error("Could not save internships in this browser.", error);
          internshipAddFormStatus.textContent = "Could not save the internship. Check browser storage settings and try again.";
          return false;
        }
        customInternships = nextInternships;
        renderCustomInternships();
        internshipAddStatus.textContent = successMessage;
        internshipAddFormStatus.textContent = successMessage;
        return true;
      }

      customInternships = loadCustomInternships();
      renderCustomInternships();

      internshipAddButton.addEventListener("click", () => {
        internshipAddDialog.showModal();
        internshipRole.focus();
      });

      internshipAddForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const role = internshipRole.value.trim();
        const company = internshipCompany.value.trim();
        const period = internshipPeriod.value.trim();
        const description = internshipDescription.value.trim();
        if (!role || !company || !period || !description) {
          internshipAddFormStatus.textContent = "Enter the role, company, period, and description.";
          return;
        }

        const nextInternships = [...customInternships, {
          id: `internship-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          role,
          company,
          period,
          description,
          createdAt: new Date().toISOString()
        }];
        if (saveCustomInternships(nextInternships, "Internship added and saved only in this browser.")) {
          internshipAddForm.reset();
        }
      });

      internshipAddCancel.addEventListener("click", () => internshipAddDialog.close());
      internshipAddDialog.addEventListener("close", () => {
        internshipAddForm.reset();
        internshipAddFormStatus.textContent = "";
      });
    }

    const skillAddButton = document.querySelector("#skill-add-button");
    const skillAddDialog = document.querySelector("#skill-add-dialog");
    const skillAddForm = document.querySelector("#skill-add-form");
    const skillList = document.querySelector("#skill-list");
    const skillDeleteList = document.querySelector("#skill-delete-list");
    const skillAddStatus = document.querySelector("#skill-add-status");
    const skillAddFormStatus = document.querySelector("#skill-add-form-status");
    const skillPreviewDialog = document.querySelector("#skill-preview-dialog");
    const skillPreviewContent = document.querySelector("#skill-preview-content");
    const skillPreviewDeleteButton = document.querySelector("#skill-preview-delete");
    const skillPreviewCloseButton = document.querySelector("#skill-preview-close");

    if (skillAddButton && skillAddDialog && skillAddForm && skillList && skillDeleteList && skillAddStatus && skillAddFormStatus && skillPreviewDialog && skillPreviewContent && skillPreviewDeleteButton && skillPreviewCloseButton) {
      const skillStorageKey = "vamsi-portfolio-custom-skills-v1";
      const skillCategory = document.querySelector("#skill-add-category");
      const skillItems = document.querySelector("#skill-add-items");
      const skillAddCancel = document.querySelector("#skill-add-cancel");
      const showSkillPreview = createEntryPreviewController(skillPreviewDialog, skillPreviewContent, skillPreviewDeleteButton, skillPreviewCloseButton);
      let customSkillGroups = [];

      configureBuiltInEntryCards(skillList, ".skill-group:not(.custom-skill-group)", showSkillPreview, "vamsi-portfolio-hidden-skills-v1", "skill group", skillAddStatus);

      function loadCustomSkillGroups() {
        try {
          const savedGroups = window.localStorage.getItem(skillStorageKey);
          if (!savedGroups) {
            return [];
          }
          const parsedGroups = JSON.parse(savedGroups);
          if (!Array.isArray(parsedGroups)) {
            throw new TypeError("Saved custom skill groups must be an array.");
          }
          parsedGroups.forEach((group) => {
            if (
              !group
              || typeof group.id !== "string"
              || !group.id
              || typeof group.category !== "string"
              || !group.category.trim()
              || !Array.isArray(group.skills)
              || !group.skills.length
              || group.skills.some((skill) => typeof skill !== "string" || !skill.trim())
              || (group.createdAt !== undefined && (typeof group.createdAt !== "string" || Number.isNaN(Date.parse(group.createdAt))))
            ) {
              throw new TypeError("A saved custom skill group has an invalid format.");
            }
          });
          return parsedGroups;
        } catch (error) {
          console.error("Could not load skill groups saved in this browser.", error);
          skillAddStatus.textContent = "Saved skill groups could not be loaded. Check browser storage and try again.";
          return [];
        }
      }

      function deleteCustomSkillGroup(group) {
        if (!window.confirm(`Delete "${group.category}" from this browser?`)) {
          return;
        }
        const nextGroups = customSkillGroups.filter((item) => item.id !== group.id);
        saveCustomSkillGroups(nextGroups, "Skill group deleted from this browser.");
      }

      function renderCustomSkillGroups() {
        skillList.querySelectorAll(".custom-skill-group").forEach((card) => card.remove());
        customSkillGroups.forEach((group) => {
          const card = document.createElement("article");
          card.className = "card skill-group custom-skill-group";
          const category = document.createElement("h3");
          category.textContent = group.category;
          const skills = document.createElement("p");
          skills.textContent = group.skills.join(", ");
          card.append(category, skills);
          appendCreatedDate(card, group.createdAt);
          const deleteButton = document.createElement("button");
          deleteButton.className = "button button-primary entry-card-delete-button";
          deleteButton.type = "button";
          deleteButton.textContent = "Delete";
          deleteButton.setAttribute("aria-label", `Delete skill group: ${group.category}`);
          enableEntryPreviewOnCard(card, group.category, showSkillPreview, deleteButton, () => deleteCustomSkillGroup(group));
          card.append(deleteButton);
          skillList.append(card);
        });
        renderCustomEntryDeleteList(skillDeleteList, customSkillGroups, (group) => group.category, deleteCustomSkillGroup);
      }

      function saveCustomSkillGroups(nextGroups, successMessage) {
        try {
          window.localStorage.setItem(skillStorageKey, JSON.stringify(nextGroups));
        } catch (error) {
          console.error("Could not save skill groups in this browser.", error);
          skillAddFormStatus.textContent = "Could not save the skill group. Check browser storage settings and try again.";
          return false;
        }
        customSkillGroups = nextGroups;
        renderCustomSkillGroups();
        skillAddStatus.textContent = successMessage;
        skillAddFormStatus.textContent = successMessage;
        return true;
      }

      customSkillGroups = loadCustomSkillGroups();
      renderCustomSkillGroups();

      skillAddButton.addEventListener("click", () => {
        skillAddDialog.showModal();
        skillCategory.focus();
      });

      skillAddForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const category = skillCategory.value.trim();
        const skills = skillItems.value.split(",").map((skill) => skill.trim()).filter(Boolean);
        if (!category || !skills.length) {
          skillAddFormStatus.textContent = "Enter a group name and at least one skill.";
          return;
        }

        const nextGroups = [...customSkillGroups, {
          id: `skill-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          category,
          skills,
          createdAt: new Date().toISOString()
        }];
        if (saveCustomSkillGroups(nextGroups, "Skill group added and saved only in this browser.")) {
          skillAddForm.reset();
        }
      });

      skillAddCancel.addEventListener("click", () => skillAddDialog.close());
      skillAddDialog.addEventListener("close", () => {
        skillAddForm.reset();
        skillAddFormStatus.textContent = "";
      });
    }

    const educationAddButton = document.querySelector("#education-add-button");
    const educationAddDialog = document.querySelector("#education-add-dialog");
    const educationAddForm = document.querySelector("#education-add-form");
    const educationList = document.querySelector("#education-list");
    const educationDeleteList = document.querySelector("#education-delete-list");
    const educationAddStatus = document.querySelector("#education-add-status");
    const educationAddFormStatus = document.querySelector("#education-add-form-status");
    const educationPreviewDialog = document.querySelector("#education-preview-dialog");
    const educationPreviewContent = document.querySelector("#education-preview-content");
    const educationPreviewDeleteButton = document.querySelector("#education-preview-delete");
    const educationPreviewCloseButton = document.querySelector("#education-preview-close");

    if (educationAddButton && educationAddDialog && educationAddForm && educationList && educationDeleteList && educationAddStatus && educationAddFormStatus && educationPreviewDialog && educationPreviewContent && educationPreviewDeleteButton && educationPreviewCloseButton) {
      const educationStorageKey = "vamsi-portfolio-custom-education-v1";
      const educationTitle = document.querySelector("#education-add-title-input");
      const educationInstitution = document.querySelector("#education-add-institution");
      const educationDetails = document.querySelector("#education-add-details");
      const educationPeriod = document.querySelector("#education-add-period");
      const educationAddCancel = document.querySelector("#education-add-cancel");
      const showEducationPreview = createEntryPreviewController(educationPreviewDialog, educationPreviewContent, educationPreviewDeleteButton, educationPreviewCloseButton);
      let customEducation = [];

      configureBuiltInEntryCards(educationList, ".card:not(.custom-education-entry)", showEducationPreview, "vamsi-portfolio-hidden-education-v1", "education entry", educationAddStatus);

      function loadCustomEducation() {
        try {
          const savedEntries = window.localStorage.getItem(educationStorageKey);
          if (!savedEntries) {
            return [];
          }
          const parsedEntries = JSON.parse(savedEntries);
          if (!Array.isArray(parsedEntries)) {
            throw new TypeError("Saved custom education entries must be an array.");
          }
          parsedEntries.forEach((entry) => {
            if (
              !entry
              || typeof entry.id !== "string"
              || !entry.id
              || typeof entry.title !== "string"
              || !entry.title.trim()
              || typeof entry.institution !== "string"
              || !entry.institution.trim()
              || typeof entry.details !== "string"
              || typeof entry.period !== "string"
              || (entry.createdAt !== undefined && (typeof entry.createdAt !== "string" || Number.isNaN(Date.parse(entry.createdAt))))
            ) {
              throw new TypeError("A saved custom education entry has an invalid format.");
            }
          });
          return parsedEntries;
        } catch (error) {
          console.error("Could not load education entries saved in this browser.", error);
          educationAddStatus.textContent = "Saved education entries could not be loaded. Check browser storage and try again.";
          return [];
        }
      }

      function deleteCustomEducationEntry(entry) {
        if (!window.confirm(`Delete "${entry.title}" from this browser?`)) {
          return;
        }
        const nextEntries = customEducation.filter((item) => item.id !== entry.id);
        saveCustomEducation(nextEntries, "Education entry deleted from this browser.");
      }

      function renderCustomEducation() {
        educationList.querySelectorAll(".custom-education-entry").forEach((card) => card.remove());
        const firstExistingEntry = educationList.querySelector(".card:not(.custom-education-entry)");
        customEducation.forEach((entry) => {
          const card = document.createElement("article");
          card.className = "card education-card custom-education-entry";
          const title = document.createElement("h3");
          title.textContent = entry.title;
          const institution = document.createElement("p");
          institution.textContent = entry.institution;
          card.append(title, institution);
          if (entry.details) {
            const details = document.createElement("p");
            details.textContent = entry.details;
            card.append(details);
          }
          if (entry.period) {
            const period = document.createElement("span");
            period.className = "education-year";
            period.textContent = entry.period;
            card.append(period);
          }
          appendCreatedDate(card, entry.createdAt);
          const deleteButton = document.createElement("button");
          deleteButton.className = "button button-primary entry-card-delete-button";
          deleteButton.type = "button";
          deleteButton.textContent = "Delete";
          deleteButton.setAttribute("aria-label", `Delete education entry: ${entry.title}`);
          enableEntryPreviewOnCard(card, entry.title, showEducationPreview, deleteButton, () => deleteCustomEducationEntry(entry));
          card.append(deleteButton);

          educationList.insertBefore(card, firstExistingEntry);
        });
        renderCustomEntryDeleteList(educationDeleteList, customEducation, (entry) => entry.title, deleteCustomEducationEntry);
      }

      function saveCustomEducation(nextEntries, successMessage) {
        try {
          window.localStorage.setItem(educationStorageKey, JSON.stringify(nextEntries));
        } catch (error) {
          console.error("Could not save education entries in this browser.", error);
          educationAddFormStatus.textContent = "Could not save the education entry. Check browser storage settings and try again.";
          return false;
        }
        customEducation = nextEntries;
        renderCustomEducation();
        educationAddStatus.textContent = successMessage;
        educationAddFormStatus.textContent = successMessage;
        return true;
      }

      customEducation = loadCustomEducation();
      renderCustomEducation();

      educationAddButton.addEventListener("click", () => {
        educationAddDialog.showModal();
        educationTitle.focus();
      });

      educationAddForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const title = educationTitle.value.trim();
        const institution = educationInstitution.value.trim();
        const details = educationDetails.value.trim();
        const period = educationPeriod.value.trim();
        if (!title || !institution) {
          educationAddFormStatus.textContent = "Enter the degree or certification and institution.";
          return;
        }

        const nextEntries = [...customEducation, {
          id: `education-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          title,
          institution,
          details,
          period,
          createdAt: new Date().toISOString()
        }];
        if (saveCustomEducation(nextEntries, "Education entry added and saved only in this browser.")) {
          educationAddForm.reset();
        }
      });

      educationAddCancel.addEventListener("click", () => educationAddDialog.close());
      educationAddDialog.addEventListener("close", () => {
        educationAddForm.reset();
        educationAddFormStatus.textContent = "";
      });
    }

    const contactAddButton = document.querySelector("#contact-add-button");
    const contactAddDialog = document.querySelector("#contact-add-dialog");
    const contactAddForm = document.querySelector("#contact-add-form");
    const contactAddLabel = document.querySelector("#contact-add-label");
    const contactAddDestination = document.querySelector("#contact-add-destination");
    const contactAddCancel = document.querySelector("#contact-add-cancel");
    const contactAddStatus = document.querySelector("#contact-add-status");
    const customContactActions = document.querySelector("#custom-contact-actions");

    if (contactAddButton && contactAddDialog && contactAddForm && contactAddLabel && contactAddDestination && contactAddCancel && contactAddStatus && customContactActions) {
      const contactStorageKey = "vamsi-portfolio-custom-contacts-v1";
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      let customContacts = [];

      function normalizeContactDestination(value) {
        const destination = value.trim();
        const email = destination.replace(/^mailto:/i, "");
        if (emailPattern.test(email)) {
          return { href: `mailto:${email}`, external: false };
        }

        const webAddress = /^[a-z][a-z\d+.-]*:/i.test(destination)
          ? destination
          : `https://${destination}`;
        try {
          const parsed = new URL(webAddress);
          if ((parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname) {
            return { href: parsed.href, external: true };
          }
        } catch {
          return null;
        }
        return null;
      }

      function loadCustomContacts() {
        try {
          const savedContacts = window.localStorage.getItem(contactStorageKey);
          if (!savedContacts) {
            return [];
          }
          const parsedContacts = JSON.parse(savedContacts);
          if (!Array.isArray(parsedContacts)) {
            throw new TypeError("Saved custom contacts must be an array.");
          }
          parsedContacts.forEach((contact) => {
            if (!contact || typeof contact.id !== "string" || !contact.id || typeof contact.label !== "string" || !contact.label.trim() || typeof contact.destination !== "string" || !normalizeContactDestination(contact.destination)) {
              throw new TypeError("A saved custom contact has an invalid format.");
            }
          });
          return parsedContacts;
        } catch (error) {
          console.error("Could not load custom contacts saved in this browser.", error);
          contactAddStatus.textContent = "Saved contact cards could not be loaded. Check browser storage and try again.";
          return [];
        }
      }

      function renderCustomContacts() {
        customContactActions.replaceChildren();
        customContacts.forEach((contact) => {
          const destination = normalizeContactDestination(contact.destination);
          const card = document.createElement("div");
          card.className = "custom-contact-card";

          const link = document.createElement("a");
          link.className = "button";
          link.href = destination.href;
          link.textContent = contact.label;
          if (destination.external) {
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            const externalIndicator = document.createElement("span");
            externalIndicator.setAttribute("aria-hidden", "true");
            externalIndicator.textContent = "↗";
            link.append(externalIndicator);
          }

          const removeButton = document.createElement("button");
          removeButton.className = "button contact-remove-button";
          removeButton.type = "button";
          removeButton.textContent = "Remove";
          removeButton.setAttribute("aria-label", `Remove contact card: ${contact.label}`);
          removeButton.addEventListener("click", () => {
            if (!window.confirm(`Remove "${contact.label}" from this browser?`)) {
              return;
            }
            const nextContacts = customContacts.filter((item) => item.id !== contact.id);
            saveCustomContacts(nextContacts, "Contact card removed from this browser.");
          });

          card.append(link, removeButton);
          customContactActions.append(card);
        });
      }

      function saveCustomContacts(nextContacts, successMessage) {
        try {
          window.localStorage.setItem(contactStorageKey, JSON.stringify(nextContacts));
        } catch (error) {
          console.error("Could not save custom contacts in this browser.", error);
          contactAddStatus.textContent = "Could not save contact cards. Check browser storage settings and try again.";
          return false;
        }
        customContacts = nextContacts;
        renderCustomContacts();
        contactAddStatus.textContent = successMessage;
        return true;
      }

      function showContactFireworks(target) {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          return;
        }

        document.querySelector(".contact-fireworks")?.remove();
        const bounds = target.getBoundingClientRect();
        const centerX = Math.min(Math.max(bounds.left + bounds.width / 2, 36), window.innerWidth - 36);
        const centerY = Math.min(Math.max(bounds.top + bounds.height / 2, 36), window.innerHeight - 36);
        const bursts = [
          { x: centerX, y: centerY },
          { x: centerX - 44, y: centerY - 18 },
          { x: centerX + 44, y: centerY - 18 }
        ];
        const particlesPerBurst = 24;
        const fireworks = document.createElement("div");
        fireworks.className = "contact-fireworks";
        fireworks.setAttribute("aria-hidden", "true");

        bursts.forEach((burst, burstIndex) => {
          const ring = document.createElement("span");
          ring.className = "contact-firework-ring";
          ring.style.setProperty("--x", `${burst.x}px`);
          ring.style.setProperty("--y", `${burst.y}px`);
          ring.style.setProperty("--hue", `${burstIndex * 120}`);
          ring.style.animationDelay = `${burstIndex * 250}ms`;
          fireworks.append(ring);

          for (let particleIndex = 0; particleIndex < particlesPerBurst; particleIndex += 1) {
            const particle = document.createElement("span");
            const angle = (particleIndex / particlesPerBurst) * Math.PI * 2;
            const distance = 85 + (particleIndex % 6) * 16;
            particle.className = "contact-firework-particle";
            particle.style.setProperty("--x", `${burst.x}px`);
            particle.style.setProperty("--y", `${burst.y}px`);
            particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
            particle.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
            particle.style.setProperty("--hue", `${Math.round((particleIndex / particlesPerBurst) * 360)}`);
            particle.style.animationDelay = `${burstIndex * 250}ms`;
            fireworks.append(particle);
          }
        });

        document.body.append(fireworks);
        window.setTimeout(() => fireworks.remove(), 5200);
      }

      customContacts = loadCustomContacts();
      renderCustomContacts();

      contactAddButton.addEventListener("click", () => {
        contactAddDialog.showModal();
        contactAddLabel.focus();
      });

      contactAddForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const label = contactAddLabel.value.trim();
        const destination = contactAddDestination.value.trim();
        if (!label) {
          contactAddStatus.textContent = "Enter a label for this contact card.";
          contactAddLabel.focus();
          return;
        }
        if (!normalizeContactDestination(destination)) {
          contactAddStatus.textContent = "Enter a valid website URL or email address.";
          contactAddDestination.focus();
          return;
        }

        const nextContacts = [...customContacts, {
          id: `contact-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          label,
          destination
        }];
        if (saveCustomContacts(nextContacts, "Contact card added and saved only in this browser.")) {
          contactAddDialog.close();
          const addedCard = customContactActions.lastElementChild;
          if (addedCard) {
            showContactFireworks(addedCard);
          }
        }
      });

      contactAddCancel.addEventListener("click", () => contactAddDialog.close());
      contactAddDialog.addEventListener("close", () => contactAddForm.reset());
    }

    const themeButton = document.querySelector("#theme-toggle");
    themeButton.addEventListener("click", () => {
      const isLight = document.documentElement.dataset.theme !== "light";
      document.documentElement.dataset.theme = isLight ? "light" : "dark";
      themeButton.setAttribute("aria-pressed", String(isLight));
      themeButton.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
    });

    const pageCarousel = document.querySelector("#page-carousel");
    if (pageCarousel) {
      const carouselTrack = document.querySelector("#carousel-track");
      const slides = [...carouselTrack.querySelectorAll(".carousel-slide")];
      const previousButton = document.querySelector("#carousel-previous");
      const nextButton = document.querySelector("#carousel-next");
      const slideButtons = [...pageCarousel.querySelectorAll("[data-slide-to]")];
      const status = document.querySelector("#carousel-status");
      const viewport = pageCarousel.querySelector(".carousel-viewport");
      const slideNames = slides.map((slide) => slide.querySelector("h3").textContent.trim());
      let activeSlide = 0;
      let pointerStartX = null;
      let suppressClick = false;

      function showSlide(index) {
        activeSlide = Math.max(0, Math.min(index, slides.length - 1));
        carouselTrack.style.transform = "translateX(-" + activeSlide * 100 + "%)";
        slides.forEach((slide, slideIndex) => {
          const isActive = slideIndex === activeSlide;
          slide.setAttribute("aria-hidden", String(!isActive));
          slide.setAttribute("aria-label", (slideIndex + 1) + " of " + slides.length + ": " + slideNames[slideIndex]);
          slide.inert = !isActive;
        });
        slideButtons.forEach((button, buttonIndex) => {
          button.setAttribute("aria-pressed", String(buttonIndex === activeSlide));
        });
        previousButton.disabled = activeSlide === 0;
        nextButton.disabled = activeSlide === slides.length - 1;
        status.textContent = "Slide " + (activeSlide + 1) + " of " + slides.length + ": " + slideNames[activeSlide];
      }

      previousButton.addEventListener("click", () => showSlide(activeSlide - 1));
      nextButton.addEventListener("click", () => showSlide(activeSlide + 1));
      slideButtons.forEach((button) => {
        button.addEventListener("click", () => showSlide(Number(button.dataset.slideTo)));
      });
      viewport.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          showSlide(activeSlide - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          showSlide(activeSlide + 1);
        }
      });
      viewport.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        pointerStartX = event.clientX;
      });
      viewport.addEventListener("pointerup", (event) => {
        if (pointerStartX === null) return;
        const distance = event.clientX - pointerStartX;
        pointerStartX = null;
        if (Math.abs(distance) > 45) {
          suppressClick = true;
          showSlide(activeSlide + (distance < 0 ? 1 : -1));
          window.setTimeout(() => {
            suppressClick = false;
          }, 0);
        }
      });
      viewport.addEventListener("pointercancel", () => {
        pointerStartX = null;
      });
      viewport.addEventListener("click", (event) => {
        if (suppressClick) {
          event.preventDefault();
          suppressClick = false;
        }
      }, true);
      showSlide(0);
    }

    const resumeText = [
        "Vamsi Krishna",
        "Python Developer",
        "Bengaluru, Karnataka, India | +91 9963138413",
        "Email: vamsikrishna20091@gmail.com",
        "LinkedIn: https://www.linkedin.com/in/vamsikrishna20091/",
        "GitHub: https://github.com/vamsikrishna20091-cloud",
        "Portfolio: https://vamsikrishna-portfolio.onrender.com/",
        "",
        "PROFESSIONAL SUMMARY",
        "Python Developer (B.Tech ECE, 2025) with Python Full Stack training and three internships in Python, data analytics, and web development. Skilled in Django and Flask, with hands-on Django ORM experience and secure REST API development using JWT authentication and role-based authorization. Connects React.js, JavaScript, and HTML5 front ends with Python back-end logic. Built a video streaming platform supporting 1,000+ concurrent users and a Flask chatbot API with under 200 ms average response time. Familiar with Python OOP, pytest, debugging, and Agile/Scrum. Seeking a Python Developer role to write scalable, well-tested back-end code.",
        "",
        "PROJECTS",
        "Automated Helmet Detection and Fine Issuance System | Python, YOLOv8, OpenCV, Deep Learning, Computer Vision, Arduino, Bluetooth",
        "Built a real-time helmet detection system using YOLOv8 and OpenCV, achieving 94%+ accuracy at 30+ FPS on live traffic video. ML-based license plate recognition cut manual review time by 70%. Arduino and Bluetooth fine issuance cut manual enforcement effort by 60%.",
        "Cloud-Based Video Streaming Platform | Python, Django, Flask, React.js, MySQL, REST API, JWT, AWS EC2/S3/CloudFront, Git",
        "Supported 1,000+ concurrent users and 10,000+ daily API requests. Stored 500+ videos in AWS S3 with 99.9% availability. Reduced buffering latency by 45% using CloudFront. Deployed on AWS EC2 with auto-scaling for 99.9% uptime and traffic spikes up to 3x baseline. Implemented JWT authentication and role-based authorization. Tested login, JWT, and streaming endpoints using Postman.",
        "ConvoMind - AI Dialogue Engine | Python, Flask, REST API, NLP, BERT, GPT-2, Hugging Face, HTML5, CSS3, JavaScript",
        "Supported 500+ concurrent user sessions with average API latency under 200 ms. Added tokenization, intent classification, and entity recognition, improving accuracy by 35% over baseline. Built a responsive interface for real-time, multi-turn chat with 95%+ uptime. Tested and debugged chatbot endpoints using Postman.",
        "Automated Solar Charging System for Smartphones | Solar Panel, Automation, Smartphone Charging",
        "Designed a solar-powered system that charges smartphones automatically without manual control.",
        "",
        "EXPERIENCE",
        "Data Analytics and Web Development Intern | YBI Foundation",
        "Performed data cleaning and data visualization as part of data analytics work. Built web pages using HTML5, CSS3, and JavaScript.",
        "Python Intern | InternPe",
        "Strengthened Python programming and problem-solving skills through hands-on tasks. Practised Python fundamentals, including functions, OOP, and data structures.",
        "Full Stack Developer Intern | Coursera",
        "Worked on full stack web development, building both front-end and back-end components. Used Python, JavaScript, HTML5, and CSS3 to connect user-facing features with server-side logic.",
        "Cloud Application Developer | Rooman Technologies | Sep 2024-Feb 2025",
        "Built scalable Python back-end components, integrated cloud services, used CI/CD, and helped deploy applications on AWS, Azure, and Google Cloud Platform.",
        "Machine Learning Intern | Celestial V Solutions | Nov 2023",
        "Led an end-to-end Python machine-learning project and analyzed real-time datasets with Pandas, NumPy, Matplotlib, and Scikit-learn.",
        "Intern | Seventh Sense Talent Solutions | Oct 2022",
        "Strengthened Python programming and problem-solving skills and mentored learners.",
        "",
        "SKILLS",
        "Languages: Python (OOP), SQL, JavaScript, TypeScript, HTML5, CSS3",
        "Back-End: Django, Flask, FastAPI, REST APIs",
        "Front-End: React.js, Bootstrap",
        "Databases: MySQL, PostgreSQL, Oracle SQL, Django ORM",
        "Security: JWT Authentication, Role-Based Authorization",
        "Testing: pytest, unittest, Postman",
        "Python Libraries: Pandas, NumPy, Matplotlib, Scikit-learn, OpenCV, Hugging Face",
        "Methodologies: Agile, Scrum",
        "",
        "EDUCATION",
        "B.Tech, Electronics and Communication Engineering | Sree Vidyanikethan Engineering College, Tirupati | 2022-2025 | CGPA 7.49",
        "Diploma, Electronics and Communication Engineering | Sree Vidyanikethan Engineering College, Tirupati | 2019-2022 | CGPA 6.87",
        "Class X | Sri Chaitanya Children’s Academy | 2019 | CGPA 9.3",
        "",
        "CERTIFICATIONS",
        "Python Full Stack Development | PySpiders Training Institute",
        "Data Analytics Virtual Experience Program | Deloitte",
        "Data Analytics | YBI Foundation",
        "Data Analytics | Coursera",
        "",
        "ACHIEVEMENTS",
        "Member, IETE Student Forum (ISF), Institution of Electronics and Telecommunication Engineers, ECE branch.",
        "",
        "SOFT SKILLS",
        "Communication, teamwork, problem solving, time management, adaptability, quick learning"
    ].join("\n");
    const resumeToggle = document.querySelector("#resume-download");
    const resumeEditorPanel = document.querySelector("#resume-editor");
    const resumeTextarea = document.querySelector("#resume-content");
    if (resumeToggle && resumeEditorPanel && resumeTextarea) {
      resumeTextarea.value = resumeText;

    resumeToggle.addEventListener("click", () => {
      const isOpen = !resumeEditorPanel.hidden;
      resumeEditorPanel.hidden = isOpen;
      resumeToggle.setAttribute("aria-expanded", String(!isOpen));
      if (isOpen) {
        resumeToggle.focus();
      } else {
        resumeTextarea.focus();
      }
    });

    document.querySelector("#close-resume-editor").addEventListener("click", () => {
      resumeEditorPanel.hidden = true;
      resumeToggle.setAttribute("aria-expanded", "false");
      resumeToggle.focus();
    });

    document.querySelector("#download-edited-resume").addEventListener("click", () => {
      const file = new Blob([resumeTextarea.value], { type: "text/plain;charset=utf-8" });
      const link = document.createElement("a");
      const objectUrl = URL.createObjectURL(file);
      link.href = objectUrl;
      link.download = "Vamsi-Krishna-Resume.txt";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    });

    }

    const yearLabel = document.querySelector("#year");
    if (yearLabel) yearLabel.textContent = String(new Date().getFullYear());
