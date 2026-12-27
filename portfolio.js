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
      const photoResetChanges = document.querySelector("#photo-reset-changes");
      const photoManageStatus = document.querySelector("#photo-manage-status");
      const photoGrid = document.querySelector(".photo-grid");
      const photoEditDialog = document.querySelector("#photo-edit-dialog");
      const photoEditForm = document.querySelector("#photo-edit-form");
      const photoEditName = document.querySelector("#photo-edit-name");
      const photoEditCaption = document.querySelector("#photo-edit-caption");
      const photoEditCancel = document.querySelector("#photo-edit-cancel");

      if (photoManageToggle && photoResetChanges && photoManageStatus && photoGrid && photoEditDialog && photoEditForm && photoEditName && photoEditCaption && photoEditCancel) {
        const photoCards = [...photoGrid.querySelectorAll(".photo-card")];
        const photoStorageKey = "vamsi-portfolio-photo-edits-v1";
        const initialPhotoDetails = new Map();
        let photoChanges = new Map();
        let editingCard = null;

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
              if (!change || !initialPhotoDetails.has(change.id) || typeof change.title !== "string" || typeof change.caption !== "string" || typeof change.deleted !== "boolean") {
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
          photoCards.forEach(renderPhotoCard);
          photoManageStatus.textContent = successMessage;
          return true;
        }

        photoCards.forEach((card) => {
          renderPhotoCard(card);
          const controls = document.createElement("div");
          controls.className = "photo-manage-controls";
          controls.hidden = true;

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
            if (!window.confirm("Hide this photo in this browser? The original image file will not be deleted.")) {
              return;
            }
            const details = photoDetailsFor(card);
            const nextChanges = new Map(photoChanges);
            nextChanges.set(card.dataset.photoId, { ...details, deleted: true });
            savePhotoChanges(nextChanges, "Photo hidden in this browser. The original image file is unchanged.");
          });

          controls.append(editButton, deleteButton);
          card.append(controls);
        });

        photoManageToggle.addEventListener("click", () => {
          const managing = photoManageToggle.getAttribute("aria-pressed") !== "true";
          photoManageToggle.setAttribute("aria-pressed", String(managing));
          photoManageToggle.textContent = managing ? "Done managing" : "Manage photos";
          photoResetChanges.hidden = !managing;
          photoCards.forEach((card) => {
            const controls = card.querySelector(".photo-manage-controls");
            if (controls) {
              controls.hidden = !managing;
            }
          });
          photoManageStatus.textContent = managing
            ? "Edit titles or captions, or hide a photo. Changes are saved only in this browser."
            : "Photo edits are saved only in this browser.";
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
          } catch (error) {
            console.error("Could not reset saved photo edits.", error);
            photoManageStatus.textContent = "Could not reset changes in this browser. Check browser storage settings and try again.";
            return;
          }
          photoChanges = new Map();
          photoCards.forEach(renderPhotoCard);
          photoManageStatus.textContent = "Photo changes reset. The original gallery is restored.";
        });
      }

      document.querySelectorAll(".photo-open").forEach((button) => {
        button.addEventListener("click", () => {
          const thumbnail = button.querySelector("img");
          const caption = button.closest("figure").querySelector("figcaption");
          photoLightboxImage.src = thumbnail.currentSrc || thumbnail.src;
          photoLightboxImage.alt = thumbnail.alt;
          photoLightboxCaption.textContent = caption ? caption.innerText.trim() : thumbnail.alt;
          photoLightbox.showModal();
        });
      });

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
        "Python Developer | Bengaluru, Karnataka, India",
        "Email: vamsikrishna20091@gmail.com",
        "LinkedIn: https://www.linkedin.com/in/vamsikrishna20091/",
        "GitHub: https://github.com/vamsikrishna20091-cloud",
        "",
        "PROFESSIONAL SUMMARY",
        "Python Developer (B.Tech ECE, 2025) with Python Full Stack training and three internships in Python, machine learning, and cloud development. Skilled in Django and Flask, Django ORM, secure REST API development, JavaScript, HTML5, React.js, Docker, CI/CD, Git, pytest, testing, debugging, and Agile/Scrum. Solved 50+ Python problems and mentored learners.",
        "",
        "PROJECTS",
        "Cloud-Based Video Streaming Platform | Python, Django, Flask, Node.js, React.js, MySQL, REST API, JWT, AWS, Git",
        "Supported 1,000+ concurrent users and 10,000+ daily API requests. Stored 500+ videos in AWS S3 with 99.9% availability. Reduced buffering latency by 45% using CloudFront. Deployed with EC2 auto-scaling for 99.9% uptime and traffic spikes up to 3x baseline.",
        "ConvoMind - AI Dialogue Engine | Python, Flask, REST API, NLP, BERT, GPT-2, Hugging Face, HTML5, CSS3, JavaScript",
        "Supported 500+ concurrent sessions with average API latency under 200 ms. NLP preprocessing improved accuracy by 35% over baseline. Responsive multi-turn chat interface with 95%+ uptime.",
        "Helmet Detection and Fine Issuance | Python, YOLOv8, OpenCV, Deep Learning, Computer Vision, Arduino, Bluetooth",
        "94%+ accuracy at 30+ FPS on live traffic video. ML-based license plate recognition cut manual review time by 70%; Arduino and Bluetooth fine issuance cut manual enforcement effort by 60%.",
        "",
        "EXPERIENCE",
        "Cloud Application Developer | Rooman Technologies | Sep 2024-Feb 2025",
        "Built scalable Python back-end components, integrated cloud services, used CI/CD, and helped deploy applications on AWS, Azure, and Google Cloud Platform.",
        "Machine Learning Intern | Celestial V Solutions | Nov 2023",
        "Led an end-to-end Python machine-learning project and analyzed real-time datasets with Pandas, NumPy, Matplotlib, and Scikit-learn.",
        "Intern | Seventh Sense Talent Solutions | Oct 2022",
        "Strengthened Python programming and problem-solving skills and mentored learners.",
        "",
        "SKILLS",
        "Python, SQL, JavaScript, TypeScript, HTML5, CSS3, Django, Flask, FastAPI, REST APIs, Node.js, React.js, Bootstrap, MySQL, PostgreSQL, MongoDB, Oracle SQL, Django ORM, AWS EC2/S3/CloudFront, Docker, CI/CD, GitHub Actions, Jenkins, Git, pytest, unittest, unit testing, API testing, Postman, data cleaning, data visualization, Pandas, NumPy, Matplotlib, Scikit-learn, OpenCV, Hugging Face.",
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
        "Data Analytics | Coursera"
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
