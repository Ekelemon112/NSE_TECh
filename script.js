const modal = document.querySelector("#actionModal");
const modalTitle = document.querySelector("#modalTitle");
const modalLabel = document.querySelector("#modalLabel");
const modalSubmit = document.querySelector(".submit-button");
const bookingMode = document.querySelector("[data-booking-mode]");
const courseOnlyFields = document.querySelector("[data-course-only]");
let activeModalType = "course";
const authProfileKey = "nsetech-auth-profile";
const adminStorageKey = "nsetech-admin-unlocked";
const adminPasscode = "NSE-ADMIN-2026";
const enrollmentsKey = "nsetech-enrollments";
const bookingsKey = "nsetech-bookings";
const pendingPaymentKey = "nsetech-pending-payment";
const paymentsKey = "nsetech-payments";
const coursesKey = "nsetech-admin-courses";
const postsKey = "nsetech-admin-posts";
const classAccessKey = "nsetech-class-access";
const classProgressKey = "nsetech-class-progress";
const certificatesKey = "nsetech-certificates";
const paymentStepKey = "nsetech-payment-step";
let authGateActive = false;
const isPortalPage = window.location.pathname.toLowerCase().endsWith("portal.html");
const isDashboardPage = window.location.pathname.toLowerCase().endsWith("dashboard.html");
const isAdminSettingsPage = window.location.pathname.toLowerCase().endsWith("admin-settings.html");
const isClassPage = window.location.pathname.toLowerCase().endsWith("class.html");
const isPaymentPage = window.location.pathname.toLowerCase().endsWith("payment.html");
const isCardPaymentPage = window.location.pathname.toLowerCase().endsWith("card-payment.html");
const isBankTransferPage = window.location.pathname.toLowerCase().endsWith("bank-transfer.html");
const motionTargets = document.querySelectorAll(
  ".about-section, .ai-section, .payment-update-section, .story-section, .value-grid article, .featured-post, .category-grid a, .service-card, .expert-card, .blog-card, .course-card, .service-detail-card, .process-grid article, .path-grid article, .cta-section"
);

function initPageLoader() {
  if (document.querySelector("[data-page-loader]")) {
    return;
  }

  const loader = document.createElement("div");
  loader.className = "page-loader";
  loader.dataset.pageLoader = "true";
  loader.setAttribute("role", "status");
  loader.setAttribute("aria-live", "polite");
  loader.innerHTML = `
    <div class="page-loader-card">
      <div class="page-loader-logo" aria-hidden="true">
        <img src="assets/nse-logo.png" alt="" />
      </div>
    </div>
  `;
  document.body.prepend(loader);

  const hideLoader = () => {
    window.setTimeout(() => {
      loader.classList.add("is-hidden");
      window.setTimeout(() => loader.remove(), 420);
    }, 4000);
  };

  if (document.readyState === "complete") {
    hideLoader();
  } else {
    window.addEventListener("load", hideLoader, { once: true });
  }
}

initPageLoader();

motionTargets.forEach((target) => {
  target.classList.add("reveal-on-scroll");
});

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.16 }
  );

  motionTargets.forEach((target) => revealObserver.observe(target));
} else {
  motionTargets.forEach((target) => target.classList.add("is-visible"));
}

window.addEventListener("pointermove", (event) => {
  document.documentElement.style.setProperty("--mouse-x", `${event.clientX}px`);
  document.documentElement.style.setProperty("--mouse-y", `${event.clientY}px`);
});

const modalCopy = {
  therapy: {
    label: "Therapist Booking",
    title: "Book a confidential support session",
    submit: "Submit Request",
  },
  advisor: {
    label: "Business Advisor Booking",
    title: "Book a growth strategy session",
    submit: "Submit Request",
  },
  course: {
    label: "Course Enrollment",
    title: "Enroll in a course",
    submit: "Enroll Now",
  },
};

function getAuthProfile() {
  try {
    return JSON.parse(localStorage.getItem(authProfileKey)) || {};
  } catch {
    return {};
  }
}

function saveAuthProfile(profile) {
  const current = getAuthProfile();
  localStorage.setItem(
    authProfileKey,
    JSON.stringify({
      name: profile?.name || current.name || "",
      email: profile?.email || current.email || "",
    })
  );
}

function isAdmin() {
  return localStorage.getItem(adminStorageKey) === "true";
}

function hasClassAccess() {
  if (localStorage.getItem(classAccessKey) === "true") {
    return true;
  }

  const latestEnrollment = getStoredList(enrollmentsKey)[0];
  if (!latestEnrollment) {
    return false;
  }

  return getStoredList(paymentsKey).some(
    (payment) =>
      payment.status === "confirmed" &&
      payment.email === latestEnrollment.email &&
      payment.courseChoice === latestEnrollment.courseChoice
  );
}

function hasPaidForClass() {
  return getStoredList(paymentsKey).some((payment) => payment.status === "confirmed");
}

function getStoredList(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

function saveStoredList(key, list) {
  localStorage.setItem(key, JSON.stringify(list));
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function fileToMediaPayload(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.size) {
      resolve(null);
      return;
    }

    const reader = new FileReader();
    reader.addEventListener("load", () => {
      resolve({
        name: file.name,
        type: file.type,
        dataUrl: reader.result,
      });
    });
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

function renderMedia(media, label = "Uploaded media") {
  if (!media?.dataUrl || !media?.type) {
    return "";
  }

  const safeLabel = escapeHtml(label);
  const safeSrc = media.dataUrl;
  const safeName = escapeHtml(media.name || label);

  if (media.type.startsWith("image/")) {
    return `<img class="uploaded-media" src="${safeSrc}" alt="${safeName}" />`;
  }

  if (media.type.startsWith("video/")) {
    return `<video class="uploaded-media" controls src="${safeSrc}" aria-label="${safeLabel}"></video>`;
  }

  if (media.type.startsWith("audio/")) {
    return `<audio class="uploaded-audio" controls src="${safeSrc}" aria-label="${safeLabel}"></audio>`;
  }

  return `<a class="media-download" href="${safeSrc}" download="${safeName}">Download ${safeName}</a>`;
}

function pdfEscape(value = "") {
  return String(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function downloadCertificatePdf(certificate) {
  const lines = [
    "NSE-TECH EDUCATION PLATFORM",
    "CERTIFICATE OF COMPLETION",
    "This certifies that",
    certificate.name,
    "successfully completed the four-week course",
    certificate.course,
    `Issued by: ${certificate.issuer}`,
    `Issued: ${certificate.issuedAt}`,
    `Certificate ID: ${certificate.id}`,
  ];
  const textCommands = lines
    .map((line, index) => {
      const size = index === 1 ? 26 : index === 3 ? 24 : index === 5 ? 18 : 12;
      const y = 720 - index * 58;
      return `BT /F1 ${size} Tf 70 ${y} Td (${pdfEscape(line)}) Tj ET`;
    })
    .join("\n");
  const stream = `0.86 0.94 0.9 rg 40 40 532 712 re f\n0.09 0.32 0.24 RG 5 w 58 58 496 676 re S\n0.78 0.54 0.14 RG 2 w 76 76 460 640 re S\n0 0 0 rg\n${textCommands}`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const blob = new Blob([pdf], { type: "application/pdf" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${certificate.id}-NSE-TECH-certificate.pdf`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function updateAuthButtons() {
  document.body.classList.toggle("admin-unlocked", isAdmin());

  document.querySelectorAll('a[href="dashboard.html"], a[href="portal.html"], a[href="admin-settings.html"]').forEach((link) => {
    link.hidden = !isAdmin();
  });
}

function setButtonLoading(button, label = "Please wait...", duration = 900) {
  if (!button || button.disabled || button.dataset.loadingBound === "locked") {
    return;
  }

  const originalText = button.dataset.originalText || button.textContent.trim();
  button.dataset.originalText = originalText;
  button.classList.add("is-loading");
  button.textContent = label;
  button.setAttribute("aria-busy", "true");
  button.disabled = true;

  window.setTimeout(() => {
    if (!button.isConnected || button.dataset.loadingBound === "locked") {
      return;
    }

    button.classList.remove("is-loading");
    button.textContent = button.dataset.originalText || originalText;
    button.removeAttribute("aria-busy");
    button.disabled = false;
  }, duration);
}

function initButtonLoadingEffects() {
  const skipSelector = [
    ".nav-toggle",
    ".close-button",
    ".live-chat-toggle",
    ".live-chat-panel header button",
    ".live-chat-panel form button",
    "[data-transfer-paid]",
    "[data-confirm-payment]",
    "[data-admin-logout]",
    "[data-admin-lock]",
    "[data-clear-demo-data]",
  ].join(",");

  document.addEventListener("click", (event) => {
    const button = event.target.closest(".button, .submit-button");

    if (!button || button.matches(skipSelector) || button.type === "submit") {
      return;
    }

    setButtonLoading(button);
  });

  document.addEventListener("submit", (event) => {
    const submitter = event.submitter;

    if (!submitter || !submitter.matches(".button, .submit-button") || submitter.matches(skipSelector)) {
      return;
    }

    if (event.target instanceof HTMLFormElement && !event.target.checkValidity()) {
      return;
    }

    setButtonLoading(submitter, "Submitting...", 1200);
  });
}

function initMobileNav() {
  const header = document.querySelector(".site-header");
  const nav = document.querySelector(".site-nav");

  if (!header || !nav || header.querySelector(".nav-toggle")) {
    return;
  }

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "nav-toggle";
  toggle.setAttribute("aria-label", "Toggle navigation");
  toggle.setAttribute("aria-expanded", "false");
  toggle.textContent = "Menu";

  toggle.addEventListener("click", () => {
    const open = header.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.textContent = open ? "Close" : "Menu";
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      header.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Menu";
    });
  });

  header.appendChild(toggle);
}

function openModal() {
  if (!modal) {
    return;
  }

  if (typeof modal.showModal === "function" && !modal.open) {
    modal.showModal();
  } else {
    modal.setAttribute("open", "");
  }
}

function unlockSite() {
  authGateActive = false;
  document.body.classList.remove("auth-locked");
  updateAuthButtons();
}

function requireAccountBeforeAccess() {
  unlockSite();

  if (isAdminSettingsPage && !isAdmin()) {
    window.location.href = "index.html";
    return;
  }

  if (isClassPage && !hasClassAccess() && !isAdmin()) {
    window.location.href = "payment.html";
  }
}

function setModalMode(type, trigger = null) {
  activeModalType = type;
  const copy = modalCopy[type] || modalCopy.course;

  modalLabel.textContent = copy.label;
  modalTitle.textContent = copy.title;
  modalSubmit.textContent = copy.submit;
  if (bookingMode) {
    bookingMode.hidden = false;
  }
  if (courseOnlyFields) {
    courseOnlyFields.hidden = type !== "course";
  }

  if (type === "course") {
    const courseSelect = document.querySelector('select[name="courseChoice"]');
    const courseName = trigger?.dataset.courseName;

    if (courseSelect && courseName) {
      if (![...courseSelect.options].some((option) => option.value === courseName || option.textContent === courseName)) {
        courseSelect.add(new Option(courseName, courseName));
      }

      courseSelect.value = courseName;
    }
  }
}

document.querySelectorAll("[data-open-modal]").forEach((button) => {
  button.addEventListener("click", () => {
    setModalMode(button.dataset.openModal, button);
    openModal();
  });
});

document.querySelector(".close-button")?.addEventListener("click", () => {
  if (authGateActive) {
    return;
  }

  if (typeof modal.close === "function") {
    modal.close();
  } else {
    modal.removeAttribute("open");
  }
});

modal?.addEventListener("cancel", (event) => {
  if (authGateActive) {
    event.preventDefault();
  }
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));

    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

// Handle modal form submission
const modalForm = document.querySelector("#actionModal form");
modalForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(modalForm);
  const name = formData.get("name");
  const email = formData.get("email");
  const date = formData.get("date");
  const courseChoice = formData.get("courseChoice");
  const experienceLevel = formData.get("experienceLevel");
  const learningGoal = formData.get("learningGoal");

  const profile = getAuthProfile();
  const resolvedName = String(name || profile.name || "").trim();
  const resolvedEmail = String(email || profile.email || "").trim();

  if (!resolvedName || !resolvedEmail || !date) {
    alert("Please fill in all fields.");
    return;
  }

  if (activeModalType === "course") {
    if (!courseChoice || !experienceLevel || !learningGoal) {
      alert("Please complete the course enrollment details.");
      return;
    }

    alert(`Thank you, ${resolvedName}! Your enrollment request for ${courseChoice} has been submitted. We'll contact you at ${resolvedEmail} with your next steps.`);
    const enrollments = getStoredList(enrollmentsKey);
    enrollments.unshift({
      name: resolvedName,
      email: resolvedEmail,
      date,
      courseChoice,
      experienceLevel,
      learningGoal,
      createdAt: new Date().toLocaleString(),
      enrolledAt: new Date().toISOString(),
    });
    saveAuthProfile({ name: resolvedName, email: resolvedEmail });
    saveStoredList(enrollmentsKey, enrollments);
    localStorage.setItem(pendingPaymentKey, JSON.stringify(enrollments[0]));
    localStorage.removeItem(classAccessKey);
    setPaymentStep("choose-method");
    refreshLiveContent();
    closeModal();
    modalForm.reset();
    window.location.href = "payment.html";
    return;
  }

  alert(`Thank you, ${resolvedName}! Your ${modalLabel.textContent.toLowerCase()} request has been submitted for ${date}. We'll contact you at ${resolvedEmail} soon.`);
  const bookings = getStoredList(bookingsKey);
  bookings.unshift({
    name: resolvedName,
    email: resolvedEmail,
    date,
    type: modalLabel.textContent,
    createdAt: new Date().toLocaleString(),
  });
  saveAuthProfile({ name: resolvedName, email: resolvedEmail });
  saveStoredList(bookingsKey, bookings);
  refreshLiveContent();

  closeModal();
  modalForm.reset();
});

function closeModal() {
  if (authGateActive) {
    return;
  }

  if (typeof modal.close === "function") {
    modal.close();
  } else {
    modal.removeAttribute("open");
  }
}

function renderAdminCourses() {
  const catalog = document.querySelector("[data-course-catalog]");

  if (!catalog) {
    return;
  }

  catalog.querySelectorAll("[data-uploaded-course]").forEach((item) => item.remove());

  getStoredList(coursesKey).forEach((course) => {
    const card = document.createElement("article");
    card.className = "course-card reveal-on-scroll is-visible";
    card.dataset.uploadedCourse = "true";
    card.innerHTML = `
      ${renderMedia(course.media, `${course.title} course media`)}
      <span class="course-level">${escapeHtml(course.level)}</span>
      <h3>${escapeHtml(course.title)}</h3>
      <p>${escapeHtml(course.description)}</p>
      <div class="course-meta">
        <span>${escapeHtml(course.duration)}</span>
        <span>${escapeHtml(course.lessons)}</span>
        <span>${escapeHtml(course.bonus)}</span>
      </div>
      <button class="button button-primary" type="button" data-open-modal="course" data-course-name="${escapeHtml(course.title)}">Enroll</button>
    `;
    card.querySelector("[data-open-modal]")?.addEventListener("click", (event) => {
      setModalMode("course", event.currentTarget);
      openModal();
    });
    catalog.appendChild(card);
  });
}

function renderAdminPosts() {
  const list = document.querySelector("[data-blog-list]");

  if (!list) {
    return;
  }

  list.querySelectorAll("[data-uploaded-post]").forEach((item) => item.remove());

  getStoredList(postsKey).forEach((post) => {
    const card = document.createElement("article");
    card.className = "blog-card reveal-on-scroll is-visible";
    card.dataset.uploadedPost = "true";
    card.innerHTML = `
      ${renderMedia(post.media, `${post.title} blog media`)}
      <span class="blog-tag">${escapeHtml(post.category)}</span>
      <h3>${escapeHtml(post.title)}</h3>
      <p>${escapeHtml(post.excerpt)}</p>
      <a href="blog.html">Read Post</a>
    `;
    list.appendChild(card);
  });
}

function renderDashboardActivity() {
  const enrollmentList = document.querySelector("[data-dashboard-enrollments]");
  const bookingList = document.querySelector("[data-dashboard-bookings]");
  const uploadedCourseList = document.querySelector("[data-dashboard-courses]");
  const uploadedPostList = document.querySelector("[data-dashboard-posts]");

  if (enrollmentList) {
    const enrollments = getStoredList(enrollmentsKey);

    if (enrollments.length) {
      enrollmentList.innerHTML = enrollments
        .slice(0, 4)
        .map(
          (item) => `
            <div>
              <strong>${item.courseChoice}</strong>
              <span>${item.experienceLevel} | Starts ${item.date}</span>
              <progress value="5" max="100"></progress>
            </div>
          `
        )
        .join("");
    }
  }

  if (bookingList) {
    const bookings = getStoredList(bookingsKey);

    if (bookings.length) {
      bookingList.innerHTML = bookings
        .slice(0, 4)
        .map(
          (item) => `
            <div>
              <span>${item.type}</span>
              <strong>${item.name}</strong>
              <p>${item.date} | ${item.email}</p>
            </div>
          `
        )
        .join("");
    }
  }

  if (uploadedCourseList) {
    const courses = getStoredList(coursesKey);

    uploadedCourseList.innerHTML = courses.length
      ? courses
          .slice(0, 5)
          .map(
          (course) => `
              <div>
                ${renderMedia(course.media, `${course.title} course media`)}
                <span>Course Upload</span>
                <strong>${escapeHtml(course.title)}</strong>
                <p>${escapeHtml(course.level)} | ${escapeHtml(course.duration)} | <a href="courses.html">Open Courses</a></p>
              </div>
            `
          )
          .join("")
      : `<div><span>Portal</span><strong>No uploaded courses yet</strong><p>Courses uploaded from Portal will appear here.</p></div>`;
  }

  if (uploadedPostList) {
    const posts = getStoredList(postsKey);

    uploadedPostList.innerHTML = posts.length
      ? posts
          .slice(0, 5)
          .map(
          (post) => `
              <div>
                ${renderMedia(post.media, `${post.title} blog media`)}
                <span>Blog Upload</span>
                <strong>${escapeHtml(post.title)}</strong>
                <p>${escapeHtml(post.category)} | <a href="blog.html">Open Blog</a></p>
              </div>
            `
          )
          .join("")
      : `<div><span>Portal</span><strong>No uploaded blog posts yet</strong><p>Blog posts uploaded from Portal will appear here.</p></div>`;
  }
}

function renderPaymentHistory() {
  const history = document.querySelector("[data-payment-history]");

  if (!history) {
    return;
  }

  const payments = getStoredList(paymentsKey);
  history.innerHTML = payments.length
    ? payments
        .slice(0, 8)
        .map(
          (payment) => `
            <div>
              <span>${payment.status === "confirmed" ? "Confirmed" : "Pending confirmation"}</span>
              <strong>${escapeHtml(payment.courseChoice)}</strong>
              <p>${escapeHtml(payment.method)} | Ref: ${escapeHtml(payment.reference)} | ${escapeHtml(payment.submittedAt || payment.paidAt || "")}</p>
              <p>${payment.slip?.name ? `Slip: ${escapeHtml(payment.slip.name)}` : "Slip: Not uploaded"}</p>
            </div>
          `
        )
        .join("")
    : `<div><span>No payment history</span><strong>Submit payment details to begin.</strong><p>Your payment status will appear here.</p></div>`;
}

function renderClassroom() {
  const classTitle = document.querySelector("[data-class-title]");
  const classSummary = document.querySelector("[data-class-summary]");
  const classMedia = document.querySelector("[data-class-media]");
  const activeTitle = document.querySelector("[data-active-module-title]");
  const activeCopy = document.querySelector("[data-active-module-copy]");
  const startButton = document.querySelector("[data-start-module]");
  const completeButton = document.querySelector("[data-complete-module]");
  const moduleCards = [...document.querySelectorAll("[data-module-card]")];
  const assessmentStatus = document.querySelector("[data-assessment-status]");
  const assessmentBadge = document.querySelector("[data-assessment-badge]");
  const assessmentForm = document.querySelector("[data-assessment-form]");
  const certificateCard = document.querySelector("[data-certificate-card]");
  const downloadCertificateButton = document.querySelector("[data-download-certificate]");

  if (!classTitle || !moduleCards.length) {
    return;
  }

  const latestEnrollment = getStoredList(enrollmentsKey)[0];
  const uploadedCourses = getStoredList(coursesKey);
  const enrolledCourse = uploadedCourses.find((course) => course.title === latestEnrollment?.courseChoice);
  const courseName = latestEnrollment?.courseChoice || "Your NSE-TECH Course";
  const progress = Number(localStorage.getItem(classProgressKey) || "0");
  const enrolledAt = latestEnrollment?.enrolledAt ? new Date(latestEnrollment.enrolledAt) : new Date(Date.now() - 28 * 24 * 60 * 60 * 1000);
  const unlockAt = new Date(enrolledAt.getTime() + 28 * 24 * 60 * 60 * 1000);
  const daysRemaining = Math.max(0, Math.ceil((unlockAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
  const fourWeeksComplete = daysRemaining === 0;
  const modulesComplete = progress >= 4;
  const assessmentUnlocked = fourWeeksComplete && modulesComplete;
  const certificates = getStoredList(certificatesKey);
  const certificate = certificates.find((item) => item.course === courseName && item.email === latestEnrollment?.email);

  classTitle.textContent = courseName;
  classSummary.textContent = enrolledCourse?.description || "Your class is ready. Start the modules below and continue at your own pace.";

  if (classMedia) {
    classMedia.innerHTML = enrolledCourse?.media ? renderMedia(enrolledCourse.media, `${courseName} media`) : "";
  }

  const modules = [
    {
      title: "Module 1: Foundations",
      copy: "Set your learning goal, understand the course structure, and complete your first practical task.",
    },
    {
      title: "Module 2: Practical Skills",
      copy: "Work through guided lessons, examples, and exercises designed for real-world application.",
    },
    {
      title: "Module 3: Project Work",
      copy: "Apply what you learned by completing a project or action plan for your career or business.",
    },
    {
      title: "Module 4: Review & Next Steps",
      copy: "Review your learning, complete your checklist, and decide your next course or support session.",
    },
  ];

  function openModule(index) {
    const module = modules[index] || modules[0];
    activeTitle.textContent = module.title;
    activeCopy.textContent = module.copy;
    moduleCards.forEach((card) => card.classList.toggle("is-active", Number(card.dataset.moduleIndex) === index));
    document.querySelector("[data-module-player]")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  moduleCards.forEach((card, index) => {
    const cardProgress = card.querySelector("progress");
    const moduleProgress = progress > index ? 100 : progress === index ? 35 : 0;
    cardProgress.value = moduleProgress;
    const openButton = card.querySelector("[data-open-module]");

    if (openButton) {
      openButton.onclick = () => openModule(index);
    }
  });

  if (startButton) {
    startButton.onclick = () => openModule(Math.min(progress, modules.length - 1));
  }

  if (completeButton) {
    completeButton.onclick = () => {
      const activeIndex = moduleCards.findIndex((card) => card.classList.contains("is-active"));
      const nextProgress = Math.min((activeIndex < 0 ? 0 : activeIndex) + 1, modules.length);
      localStorage.setItem(classProgressKey, String(nextProgress));
      renderClassroom();
      alert(nextProgress === modules.length ? "Class completed. Well done." : "Module completed. Next module unlocked.");
    };
  }

  if (assessmentStatus && assessmentBadge && assessmentForm) {
    if (certificate) {
      assessmentStatus.textContent = "You passed the assessment. Your certificate has been issued by NSE-TECH.";
      assessmentBadge.textContent = "Passed";
      assessmentForm.hidden = true;
    } else if (assessmentUnlocked) {
      assessmentStatus.textContent = "All four weekly modules are complete. Take the test to receive your certificate.";
      assessmentBadge.textContent = "Open";
      assessmentForm.hidden = false;
    } else if (!modulesComplete) {
      assessmentStatus.textContent = `Complete all four weekly modules to unlock the certificate test. ${4 - progress} module${4 - progress === 1 ? "" : "s"} remaining.`;
      assessmentBadge.textContent = "Locked";
      assessmentForm.hidden = true;
    } else {
      assessmentStatus.textContent = `Your certificate test unlocks in ${daysRemaining} day${daysRemaining === 1 ? "" : "s"}.`;
      assessmentBadge.textContent = "Locked";
      assessmentForm.hidden = true;
    }
  }

  if (certificateCard) {
    certificateCard.hidden = !certificate;

    if (certificate) {
      certificateCard.querySelector("[data-certificate-name]").textContent = certificate.name;
      certificateCard.querySelector("[data-certificate-course]").textContent = certificate.course;
      certificateCard.querySelector("[data-certificate-date]").textContent = `Issued: ${certificate.issuedAt}`;
      certificateCard.querySelector("[data-certificate-id]").textContent = `ID: ${certificate.id}`;
    }
  }

  if (downloadCertificateButton) {
    downloadCertificateButton.onclick = () => {
      if (!certificate) {
        alert("Pass the certificate test first.");
        return;
      }

      downloadCertificatePdf(certificate);
    };
  }

  if (assessmentForm) {
    assessmentForm.onsubmit = (event) => {
      event.preventDefault();

      if (!assessmentUnlocked) {
        alert("The certificate test unlocks after all four modules are complete and four weeks have passed.");
        return;
      }

      const answers = [...new FormData(assessmentForm).values()];
      const score = answers.filter((answer) => answer === "correct").length;

      if (score < 2) {
        alert(`You scored ${score}/3. Please review the modules and try again.`);
        return;
      }

      const issuedCertificate = {
        id: `NSE-${Date.now().toString(36).toUpperCase()}`,
        name: latestEnrollment?.name || "NSE-TECH Member",
        email: latestEnrollment?.email || "",
        course: courseName,
        score: `${score}/3`,
        issuedAt: new Date().toLocaleDateString(),
        issuer: "NSE-TECH Education Platform",
      };

      certificates.unshift(issuedCertificate);
      saveStoredList(certificatesKey, certificates);
      assessmentForm.reset();
      renderClassroom();
      alert("Congratulations. Your certificate has been issued by NSE-TECH.");
    };
  }
}

function refreshLiveContent() {
  updateAuthButtons();
  renderAdminCourses();
  renderAdminPosts();
  renderDashboardActivity();
  renderClassroom();
  renderPaymentHistory();
}

function getPendingPayment() {
  return JSON.parse(localStorage.getItem(pendingPaymentKey) || "null");
}

function setPaymentStep(step) {
  localStorage.setItem(paymentStepKey, step);
}

function getPaymentStep() {
  return localStorage.getItem(paymentStepKey) || "choose-method";
}

function generatePaymentReference(prefix = "NSE") {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 9000 + 1000)}`;
}

function generateNseTransferAccount(pendingPayment) {
  const seed = `${pendingPayment?.email || ""}|${pendingPayment?.courseChoice || ""}|NSE-TECH`;
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 10000000000;
  }
  return {
    bankName: "First Bank",
    accountName: `NSE-${(pendingPayment?.name || "STUDENT").toUpperCase().replace(/[^A-Z ]/g, "").slice(0, 18)}`.trim(),
    accountNumber: String(Math.abs(hash)).padStart(10, "0"),
  };
}

function hasPendingSubmissionForEnrollment(pendingPayment) {
  if (!pendingPayment) {
    return false;
  }

  return getStoredList(paymentsKey).some(
    (payment) =>
      payment.status === "pending" &&
      payment.email === pendingPayment.email &&
      payment.courseChoice === pendingPayment.courseChoice
  );
}

async function submitPendingPayment(method, form, pendingPayment, methodMeta = {}) {
  const formData = new FormData(form);
  const slip = await fileToMediaPayload(formData.get("paymentSlip"));
  const rawReference = String(formData.get("paymentReference") || "").trim();
  const reference = rawReference || generatePaymentReference(method === "Card" ? "CARD" : "BANK");
  const payment = {
    id: `PAY-${Date.now().toString(36).toUpperCase()}`,
    courseChoice: pendingPayment.courseChoice,
    name: pendingPayment.name,
    email: pendingPayment.email,
    payerName: formData.get("payerName") || pendingPayment.name,
    method,
    reference,
    methodMeta,
    slip,
    status: "pending",
    submittedAt: new Date().toLocaleString(),
  };
  const payments = getStoredList(paymentsKey);
  payments.unshift(payment);
  saveStoredList(paymentsKey, payments);
}

function initPaymentPage() {
  if (!isPaymentPage) {
    return;
  }

  const pendingPayment = getPendingPayment();
  const courseSummary = document.querySelector("[data-payment-course]");
  const paymentForm = document.querySelector("[data-payment-form]");
  const stepInfo = document.querySelector("[data-payment-step-info]");
  const pendingSubmission = hasPendingSubmissionForEnrollment(pendingPayment);

  if (!pendingPayment) {
    courseSummary.textContent = "No pending course payment found. Please enroll in a course first.";
    if (stepInfo) {
      stepInfo.textContent = "Step 1 of 4: Enroll in a course first.";
    }
    paymentForm?.setAttribute("hidden", "hidden");
    return;
  }

  if (pendingSubmission) {
    if (stepInfo) {
      stepInfo.textContent = "Step 3 of 4: Payment submitted. Waiting for NSE admin confirmation.";
    }
    paymentForm?.setAttribute("hidden", "hidden");
  } else {
    if (stepInfo) {
      stepInfo.textContent = "Step 1 of 4: Choose your payment method.";
    }
    paymentForm?.removeAttribute("hidden");
  }

  courseSummary.textContent = `${pendingPayment.courseChoice} for ${pendingPayment.name} (${pendingPayment.email})`;

  paymentForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(paymentForm);
    const method = formData.get("paymentMethod");

    if (method === "Card") {
      setPaymentStep("card");
      window.location.href = "card-payment.html";
      return;
    }

    if (method === "Bank Transfer") {
      setPaymentStep("bank-transfer");
      window.location.href = "bank-transfer.html";
      return;
    }

    alert("Please select a valid payment method.");
  });
}

function initCardPaymentPage() {
  if (!isCardPaymentPage) {
    return;
  }

  const pendingPayment = getPendingPayment();
  const courseSummary = document.querySelector("[data-payment-course]");
  const form = document.querySelector("[data-card-payment-form]");
  const stepInfo = document.querySelector("[data-payment-step-info]");

  if (!pendingPayment) {
    courseSummary.textContent = "No pending course payment found. Please enroll in a course first.";
    if (stepInfo) {
      stepInfo.textContent = "Step 1 of 4: Enroll first.";
    }
    form?.setAttribute("hidden", "hidden");
    return;
  }

  if (getPaymentStep() !== "card") {
    window.location.href = "payment.html";
    return;
  }

  if (hasPendingSubmissionForEnrollment(pendingPayment)) {
    courseSummary.textContent = "A payment is already pending confirmation for this course enrollment.";
    if (stepInfo) {
      stepInfo.textContent = "Step 3 of 4: Waiting for admin confirmation.";
    }
    form?.setAttribute("hidden", "hidden");
    return;
  }

  form?.removeAttribute("hidden");
  if (stepInfo) {
    stepInfo.textContent = "Step 2 of 4: Pay through your secure channel, then upload proof.";
  }
  courseSummary.textContent = `${pendingPayment.courseChoice} for ${pendingPayment.name} (${pendingPayment.email})`;
  const payerNameInput = form?.querySelector('input[name="payerName"]');
  if (payerNameInput) {
    payerNameInput.value = pendingPayment.name || getAuthProfile().name || "";
    payerNameInput.readOnly = true;
  }

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const reference = String(formData.get("paymentReference") || "").trim();

    if (reference.length < 4) {
      alert("Enter the transaction reference from your secure payment channel.");
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Processing...";
    }

    await submitPendingPayment("Card", form, pendingPayment, {
      paymentChannel: formData.get("paymentChannel"),
    });
    setPaymentStep("submitted");
    alert("Online payment reference submitted successfully. NSE system must confirm it before class access is granted.");
    refreshLiveContent();
    window.location.href = "payment.html";
  });
}

function initBankTransferPage() {
  if (!isBankTransferPage) {
    return;
  }

  const pendingPayment = getPendingPayment();
  const courseSummary = document.querySelector("[data-payment-course]");
  const form = document.querySelector("[data-bank-transfer-form]");
  const stepInfo = document.querySelector("[data-payment-step-info]");
  const accountNameNode = document.querySelector("[data-nse-account-name]");
  const bankNameNode = document.querySelector("[data-nse-bank-name]");
  const accountNumberNode = document.querySelector("[data-nse-account-number]");
  const paidButton = document.querySelector("[data-transfer-paid]");
  const transferStatus = document.querySelector("[data-transfer-status]");
  const confirmationBlock = document.querySelector("[data-transfer-confirmation]");

  if (!pendingPayment) {
    courseSummary.textContent = "No pending course payment found. Please enroll in a course first.";
    if (stepInfo) {
      stepInfo.textContent = "Step 1 of 4: Enroll first.";
    }
    form?.setAttribute("hidden", "hidden");
    return;
  }

  if (getPaymentStep() !== "bank-transfer") {
    window.location.href = "payment.html";
    return;
  }

  if (hasPendingSubmissionForEnrollment(pendingPayment)) {
    courseSummary.textContent = "A payment is already pending confirmation for this course enrollment.";
    if (stepInfo) {
      stepInfo.textContent = "Step 3 of 4: Waiting for admin confirmation.";
    }
    form?.setAttribute("hidden", "hidden");
    return;
  }

  form?.removeAttribute("hidden");
  if (stepInfo) {
    stepInfo.textContent = "Step 2 of 4: Make transfer, then upload slip.";
  }
  courseSummary.textContent = `${pendingPayment.courseChoice} for ${pendingPayment.name} (${pendingPayment.email})`;
  const generatedAccount = generateNseTransferAccount(pendingPayment);
  if (accountNameNode) {
    accountNameNode.textContent = generatedAccount.accountName;
  }
  if (bankNameNode) {
    bankNameNode.textContent = generatedAccount.bankName;
  }
  if (accountNumberNode) {
    accountNumberNode.textContent = generatedAccount.accountNumber;
  }
  if (confirmationBlock) {
    confirmationBlock.hidden = true;
  }
  if (transferStatus) {
    transferStatus.textContent = "Complete transfer first, then click \"I've Made Payment\".";
  }
  paidButton?.addEventListener("click", () => {
    if (confirmationBlock) {
      confirmationBlock.hidden = false;
    }
    if (transferStatus) {
      transferStatus.textContent = "Step 3 of 4: Upload slip and submit for NSE confirmation.";
    }
    paidButton.disabled = true;
    paidButton.textContent = "Payment Marked";
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (confirmationBlock?.hidden) {
      alert("Click \"I've Made Payment\" before submitting confirmation.");
      return;
    }
    const formData = new FormData(form);
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Submitting...";
    }

    await submitPendingPayment("Bank Transfer", form, pendingPayment, {
      senderBank: formData.get("senderBank"),
      senderAccountName: formData.get("senderAccountName"),
      nseBankName: generatedAccount.bankName,
      nseAccountName: generatedAccount.accountName,
      nseAccountNumber: generatedAccount.accountNumber,
    });
    setPaymentStep("submitted");
    alert("Bank transfer submitted. NSE system must confirm it before class access is granted.");
    refreshLiveContent();
    window.location.href = "payment.html";
  });
}

function initLiveChat() {
  if (document.querySelector("[data-live-chat]")) {
    return;
  }

  const chat = document.createElement("section");
  chat.className = "live-chat";
  chat.dataset.liveChat = "true";
  chat.innerHTML = `
    <button class="live-chat-toggle" type="button" aria-label="Open live chat">Chat</button>
    <div class="live-chat-panel" hidden>
      <header>
        <strong>NSE-TECH AI Assistant</strong>
        <button type="button" aria-label="Close live chat">x</button>
      </header>
      <div class="live-chat-messages" data-chat-messages>
        <p><strong>AI Assistant:</strong> Tell me your goal and I will suggest the best NSE-TECH next step.</p>
      </div>
      <form data-chat-form>
        <input name="message" type="text" placeholder="Type your message..." autocomplete="off" />
        <button type="submit">Send</button>
      </form>
    </div>
  `;
  document.body.appendChild(chat);

  const toggle = chat.querySelector(".live-chat-toggle");
  const panel = chat.querySelector(".live-chat-panel");
  const close = panel.querySelector("header button");
  const form = chat.querySelector("[data-chat-form]");
  const messages = chat.querySelector("[data-chat-messages]");

  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
  });

  close.addEventListener("click", () => {
    panel.hidden = true;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = new FormData(form).get("message")?.trim();

    if (!message) {
      return;
    }

    messages.insertAdjacentHTML("beforeend", `<p><strong>You:</strong> ${escapeHtml(message)}</p>`);
    form.reset();
    setTimeout(() => {
      messages.insertAdjacentHTML("beforeend", `<p><strong>AI Assistant:</strong> ${escapeHtml(getAiRecommendation("general", message))}</p>`);
      messages.scrollTop = messages.scrollHeight;
    }, 350);
    messages.scrollTop = messages.scrollHeight;
  });
}

function getAiRecommendation(goal = "general", prompt = "") {
  const text = String(prompt).toLowerCase();
  const recommendations = {
    course: "Recommended path: start with Web Development Foundations if you are new, then add AI Productivity once you can use basic digital tools. Action plan: pick one course, schedule three weekly study blocks, and build one small project as proof of skill.",
    therapy: "Recommended path: prepare three notes before booking: what feels stressful, what you want to change, and what support would feel useful. Action plan: choose a private session date and write one goal for the conversation.",
    advisor: "Recommended path: gather your offer, current challenge, monthly numbers, and one decision you need to make. Action plan: book an advisory call and bring those notes so the session can focus on strategy.",
    career: "Recommended path: choose one target role, list the skills required, then pick a course that creates proof of skill. Action plan: complete one beginner course and publish a small portfolio sample.",
    summary: "AI summary mode: turn the material into three parts: the main idea, the practical steps, and one exercise. Action plan: rewrite the lesson in your own words, then practice the smallest useful task from it.",
    general: "Recommended path: choose one clear goal: learn a skill, improve wellbeing, or solve a business problem. Action plan: start with the matching NSE-TECH course, therapist, or advisor option and review progress weekly.",
  };

  if (text.includes("stress") || text.includes("anxiety") || text.includes("therapy") || text.includes("mental")) {
    return recommendations.therapy;
  }

  if (text.includes("business") || text.includes("startup") || text.includes("sales") || text.includes("funding")) {
    return recommendations.advisor;
  }

  if (text.includes("career") || text.includes("job") || text.includes("work")) {
    return recommendations.career;
  }

  if (text.includes("summary") || text.includes("summarize") || text.includes("explain") || text.includes("material")) {
    return recommendations.summary;
  }

  if (text.includes("course") || text.includes("learn") || text.includes("tech") || text.includes("skill")) {
    return recommendations.course;
  }

  return recommendations[goal] || recommendations.general;
}

function initAiAssistant() {
  const aiForm = document.querySelector("[data-ai-form]");
  const aiResult = document.querySelector("[data-ai-result]");

  if (!aiForm || !aiResult) {
    return;
  }

  aiForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(aiForm);
    const recommendation = getAiRecommendation(formData.get("goal"), formData.get("prompt"));

    aiResult.innerHTML = `
      <strong>Recommended next step</strong>
      <p>${escapeHtml(recommendation)}</p>
      <small>This AI guide is for planning support only. Therapy, payment, and business decisions should still be confirmed with a qualified NSE-TECH professional.</small>
    `;
  });
}

function initPortal() {
  if (!isPortalPage) {
    return;
  }

  const gate = document.querySelector("[data-portal-gate]");
  const workspace = document.querySelector("[data-portal-workspace]");
  const loginForm = document.querySelector("[data-portal-login]");
  const courseForm = document.querySelector("[data-course-upload]");
  const postForm = document.querySelector("[data-post-upload]");
  const logoutButton = document.querySelector("[data-admin-logout]");
  const courseList = document.querySelector("[data-admin-course-list]");
  const postList = document.querySelector("[data-admin-post-list]");
  const paymentList = document.querySelector("[data-admin-payment-list]");

  function renderPortalLists() {
    if (courseList) {
      const courses = getStoredList(coursesKey);
      courseList.innerHTML = courses.length
        ? courses.map((course) => `<li><strong>${escapeHtml(course.title)}</strong><span>${escapeHtml(course.level)} | ${escapeHtml(course.duration)}</span>${course.media?.name ? `<span>Media: ${escapeHtml(course.media.name)}</span>` : ""}<a href="courses.html">View on Courses</a></li>`).join("")
        : "<li>No uploaded courses yet.</li>";
    }

    if (postList) {
      const posts = getStoredList(postsKey);
      postList.innerHTML = posts.length
        ? posts.map((post) => `<li><strong>${escapeHtml(post.title)}</strong><span>${escapeHtml(post.category)}</span>${post.media?.name ? `<span>Media: ${escapeHtml(post.media.name)}</span>` : ""}<a href="blog.html">View on Blog</a></li>`).join("")
        : "<li>No uploaded blog posts yet.</li>";
    }

    if (paymentList) {
      const payments = getStoredList(paymentsKey);
      paymentList.innerHTML = payments.length
        ? payments
            .map(
              (payment) => `
                <li>
                  <strong>${escapeHtml(payment.courseChoice)}</strong>
                  <span>${escapeHtml(payment.name)} | ${escapeHtml(payment.email)}</span>
                  <span>${escapeHtml(payment.method)} | Ref: ${escapeHtml(payment.reference)}</span>
                  <span>${payment.slip?.name ? `Slip: ${escapeHtml(payment.slip.name)}` : "Slip: Not uploaded"}</span>
                  <span>Status: ${escapeHtml(payment.status)}</span>
                  ${
                    payment.status === "pending"
                      ? `<button class="button button-primary" type="button" data-confirm-payment="${escapeHtml(payment.id)}">Confirm & Grant Class</button>`
                      : `<a href="class.html">Class access granted</a>`
                  }
                </li>
              `
            )
            .join("")
        : "<li>No payment submissions yet.</li>";

      paymentList.querySelectorAll("[data-confirm-payment]").forEach((button) => {
        button.addEventListener("click", () => {
          const payments = getStoredList(paymentsKey);
          const payment = payments.find((item) => item.id === button.dataset.confirmPayment);

          if (!payment) {
            return;
          }

          payment.status = "confirmed";
          payment.confirmedAt = new Date().toLocaleString();
          saveStoredList(paymentsKey, payments);
          localStorage.setItem(classAccessKey, "true");
          const pending = getPendingPayment();
          if (pending && pending.email === payment.email && pending.courseChoice === payment.courseChoice) {
            localStorage.removeItem(pendingPaymentKey);
          }
          setPaymentStep("confirmed");
          renderPortalLists();
          refreshLiveContent();
          alert("Payment confirmed. Class access has been granted.");
        });
      });
    }
  }

  function updatePortalView() {
    const isAdmin = localStorage.getItem(adminStorageKey) === "true";
    gate.hidden = isAdmin;
    workspace.hidden = !isAdmin;
    renderPortalLists();
  }

  loginForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const passcode = new FormData(loginForm).get("adminPasscode");

    if (passcode !== adminPasscode) {
      alert("Wrong portal passcode.");
      return;
    }

    localStorage.setItem(adminStorageKey, "true");
    updatePortalView();
    updateAuthButtons();
  });

  courseForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(courseForm);
    const data = Object.fromEntries(formData);
    data.media = await fileToMediaPayload(formData.get("courseMedia"));
    delete data.courseMedia;
    const courses = getStoredList(coursesKey);
    courses.unshift(data);
    try {
      saveStoredList(coursesKey, courses);
    } catch {
      alert("This file is too large for browser storage. Try a smaller audio/video file.");
      return;
    }
    courseForm.reset();
    renderPortalLists();
    refreshLiveContent();
    alert("Course uploaded to the Courses page.");
  });

  postForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(postForm);
    const data = Object.fromEntries(formData);
    data.media = await fileToMediaPayload(formData.get("postMedia"));
    delete data.postMedia;
    const posts = getStoredList(postsKey);
    posts.unshift(data);
    try {
      saveStoredList(postsKey, posts);
    } catch {
      alert("This file is too large for browser storage. Try a smaller photo/video file.");
      return;
    }
    postForm.reset();
    renderPortalLists();
    refreshLiveContent();
    alert("Blog post uploaded to the Blog page.");
  });

  logoutButton?.addEventListener("click", () => {
    localStorage.removeItem(adminStorageKey);
    updatePortalView();
    updateAuthButtons();
  });

  updatePortalView();
}

document.querySelectorAll(".settings-form .button[type='button']").forEach((button) => {
  button.addEventListener("click", () => {
    const form = button.closest("form");

    if (form && !form.checkValidity()) {
      form.reportValidity();
      return;
    }

    alert("Settings saved successfully.");
  });
});

document.querySelector("[data-admin-lock]")?.addEventListener("click", () => {
  localStorage.removeItem(adminStorageKey);
  updateAuthButtons();
  window.location.href = "index.html";
});

document.querySelector("[data-clear-demo-data]")?.addEventListener("click", () => {
  if (!confirm("Clear uploaded courses, blog posts, enrollments, and bookings from this browser?")) {
    return;
  }

  [coursesKey, postsKey, enrollmentsKey, bookingsKey, paymentsKey, pendingPaymentKey, classAccessKey, classProgressKey, certificatesKey, paymentStepKey, authProfileKey].forEach((key) => {
    localStorage.removeItem(key);
  });
  refreshLiveContent();
  alert("Demo data cleared.");
});

window.addEventListener("storage", (event) => {
  if ([adminStorageKey, enrollmentsKey, bookingsKey, paymentsKey, pendingPaymentKey, coursesKey, postsKey, classProgressKey, certificatesKey, paymentStepKey, authProfileKey].includes(event.key)) {
    refreshLiveContent();
  }
});

refreshLiveContent();
initMobileNav();
initPortal();
initPaymentPage();
initCardPaymentPage();
initBankTransferPage();
initLiveChat();
initAiAssistant();
initButtonLoadingEffects();
requireAccountBeforeAccess();

