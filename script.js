"use strict";

/* =========================================================
   SUPABASE
========================================================= */

const SUPABASE_URL =
  "YOUR_SUPABASE_PROJECT_URL";

const SUPABASE_ANON_KEY =
  "YOUR_SUPABASE_ANON_KEY";

const supabaseClient =
  window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );


/* =========================================================
   STATE
========================================================= */

let currentUser = null;
let profile = null;

let customization = {
  interests: [],
  learningStyles: []
};


/* =========================================================
   DOM
========================================================= */

const authScreen =
  document.getElementById("authScreen");

const app =
  document.getElementById("app");

const loginPanel =
  document.getElementById("loginPanel");

const registerPanel =
  document.getElementById("registerPanel");

const recoverPanel =
  document.getElementById("recoverPanel");


/* =========================================================
   INITIALIZE
========================================================= */

document.addEventListener(
  "DOMContentLoaded",
  initialize
);


async function initialize() {

  const {
    data: {
      session
    }
  } =
    await supabaseClient.auth.getSession();


  if (session) {

    currentUser =
      session.user;

    await loadProfile();

  } else {

    showAuth();

  }


  setupTheme();

}


/* =========================================================
   AUTH UI
========================================================= */

function showAuth() {

  authScreen.style.display =
    "grid";

  app.classList.remove("active");

}


function showApp() {

  authScreen.style.display =
    "none";

  app.classList.add("active");

}


function showPanel(panel) {

  document
    .querySelectorAll(".auth-panel")
    .forEach(item => {

      item.classList.remove("active");

    });


  const target =
    document.getElementById(
      `${panel}Panel`
    );


  if (target) {

    target.classList.add("active");

  }

}


/* =========================================================
   REGISTER
========================================================= */

document
  .getElementById("registerForm")
  .addEventListener(
    "submit",
    register
  );


async function register(event) {

  event.preventDefault();


  const username =
    document
      .getElementById("registerUsername")
      .value
      .trim()
      .toLowerCase();


  const password =
    document
      .getElementById("registerPassword")
      .value;


  const confirmation =
    document
      .getElementById(
        "registerPasswordConfirm"
      )
      .value;


  if (!/^[a-z0-9_]{3,24}$/.test(username)) {

    toast(
      "Username: 3–24 characters, letters, numbers or underscore only."
    );

    return;

  }


  if (password.length < 8) {

    toast(
      "Password must be at least 8 characters."
    );

    return;

  }


  if (password !== confirmation) {

    toast(
      "Passwords do not match."
    );

    return;

  }


  setLoading(
    event.target,
    true
  );


  try {

    /*
      We use a synthetic internal email because
      Supabase Auth expects an email/phone identity.

      Students never need to know this address.
    */

    const internalEmail =
      `${username}@accounts.learnly.local`;


    const {
      data,
      error
    } =
      await supabaseClient.auth.signUp({

        email: internalEmail,

        password,

        options: {

          data: {
            username
          }

        }

      });


    if (error) {

      throw error;

    }


    if (!data.user) {

      throw new Error(
        "Account could not be created."
      );

    }


    currentUser =
      data.user;


    /*
      The profile row is created by the
      database trigger in supabase-schema.sql.
    */

    await loadProfile();


    toast(
      "Account created."
    );


    showApp();


  } catch (error) {

    console.error(error);

    toast(
      readableAuthError(error)
    );

  } finally {

    setLoading(
      event.target,
      false
    );

  }

}


/* =========================================================
   LOGIN
========================================================= */

document
  .getElementById("loginForm")
  .addEventListener(
    "submit",
    login
  );


async function login(event) {

  event.preventDefault();


  const username =
    document
      .getElementById("loginUsername")
      .value
      .trim()
      .toLowerCase();


  const password =
    document
      .getElementById("loginPassword")
      .value;


  if (!username || !password) {

    toast(
      "Enter your username and password."
    );

    return;

  }


  setLoading(
    event.target,
    true
  );


  try {

    const internalEmail =
      `${username}@accounts.learnly.local`;


    const {
      data,
      error
    } =
      await supabaseClient.auth.signInWithPassword({

        email: internalEmail,

        password

      });


    if (error) {

      throw error;

    }


    currentUser =
      data.user;


    await loadProfile();

    showApp();


    toast(
      "Welcome back."
    );


  } catch (error) {

    console.error(error);

    toast(
      "Incorrect username or password."
    );

  } finally {

    setLoading(
      event.target,
      false
    );

  }

}


/* =========================================================
   LOAD PROFILE
========================================================= */

async function loadProfile() {

  if (!currentUser) {

    showAuth();

    return;

  }


  const {
    data,
    error
  } =
    await supabaseClient
      .from("profiles")
      .select("*")
      .eq("id", currentUser.id)
      .single();


  if (error) {

    console.error(error);

    toast(
      "Your account exists, but the profile could not be loaded."
    );

    return;

  }


  profile = data;

  renderDashboard();

}


/* =========================================================
   DASHBOARD
========================================================= */

function renderDashboard() {

  if (!profile) return;


  document.getElementById(
    "headerUsername"
  ).textContent =
    profile.username;


  document.getElementById(
    "menuUsername"
  ).textContent =
    profile.username;


  document.getElementById(
    "welcomeTitle"
  ).textContent =
    profile.interests?.length
      ? `Built around ${formatName(profile.interests[0])}.`
      : "Welcome back.";


  document.getElementById(
    "welcomeDescription"
  ).textContent =
    generateDescription();


  renderSubjects();

  renderMethod();

  renderLesson();

  renderStats();

  applyTheme();

}


function generateDescription() {

  if (
    !profile.learning_styles ||
    profile.learning_styles.length === 0
  ) {

    return "A clean learning space built around your subjects.";

  }


  const style =
    profile.learning_styles[0];


  const descriptions = {

    visual:
      "Lessons will use visual relationships and diagrams where useful.",

    examples:
      "Lessons will connect concepts to practical examples.",

    step:
      "Lessons will break difficult topics into logical steps.",

    stories:
      "Lessons will use useful analogies and context.",

    practice:
      "Lessons will move quickly into active practice.",

    mixed:
      "Lessons will combine multiple learning methods."

  };


  return (
    descriptions[style] ||
    descriptions.mixed
  );

}


/* =========================================================
   SUBJECTS
========================================================= */

const subjectData = {

  Physics: [
    "F",
    "Motion, forces and energy"
  ],

  Chemistry: [
    "C",
    "Matter, reactions and structure"
  ],

  Mathematics: [
    "∑",
    "Algebra and problem solving"
  ],

  "Computer Science": [
    "</>",
    "Logic and algorithms"
  ],

  Biology: [
    "B",
    "Cells, organisms and systems"
  ],

  English: [
    "A",
    "Language and communication"
  ]

};


function renderSubjects() {

  const grid =
    document.getElementById(
      "subjectGrid"
    );


  grid.innerHTML = "";


  const subjects =
    profile.subjects || [];


  subjects.forEach(subject => {

    const data =
      subjectData[subject] ||
      [
        "•",
        "Your learning subject"
      ];


    const card =
      document.createElement("article");


    card.className =
      "subject-card";


    card.innerHTML = `

      <div class="subject-symbol">
        ${escapeHtml(data[0])}
      </div>

      <h3>
        ${escapeHtml(subject)}
      </h3>

      <p>
        ${escapeHtml(data[1])}
      </p>

    `;


    grid.appendChild(card);

  });


  document.getElementById(
    "subjectCount"
  ).textContent =
    subjects.length;

}


/* =========================================================
   ADD SUBJECT
========================================================= */

function openSubjectModal() {

  document
    .getElementById("subjectModal")
    .classList.add("active");

}


function closeSubjectModal() {

  document
    .getElementById("subjectModal")
    .classList.remove("active");

}


async function addSubject(subject) {

  const subjects =
    [...(profile.subjects || [])];


  if (!subjects.includes(subject)) {

    subjects.push(subject);

  }


  const {
    error
  } =
    await supabaseClient
      .from("profiles")
      .update({
        subjects
      })
      .eq("id", currentUser.id);


  if (error) {

    toast(
      "Could not save subject."
    );

    return;

  }


  profile.subjects =
    subjects;


  closeSubjectModal();

  renderDashboard();

}


/* =========================================================
   LESSON
========================================================= */

function getLesson() {

  const subject =
    profile.subjects?.[0] ||
    "Physics";


  const lessons = {

    Physics: {
      title: "Understanding Motion",
      description:
        "Build the foundation of motion before moving into equations.",
      example:
        "Think about a car changing position over time. Motion starts with describing how that position changes.",
      duration: "20 min"
    },

    Chemistry: {
      title: "Inside the Atom",
      description:
        "Understand atomic structure before moving into electronic configuration.",
      example:
        "The nucleus contains protons and neutrons, while electrons occupy regions around it.",
      duration: "18 min"
    },

    Mathematics: {
      title: "Understanding Functions",
      description:
        "Build the core idea of functions before working with equations and graphs.",
      example:
        "A function takes an input and produces an output according to a defined rule.",
      duration: "22 min"
    },

    "Computer Science": {
      title: "Thinking Like a Programmer",
      description:
        "Learn how problems can be broken into smaller logical instructions.",
      example:
        "Before coding, identify the input, process and expected output.",
      duration: "20 min"
    },

    Biology: {
      title: "The Cell",
      description:
        "Build a clear mental model of the cell and its major components.",
      example:
        "Different cell structures perform different jobs while working as one system.",
      duration: "19 min"
    },

    English: {
      title: "Understanding Meaning",
      description:
        "Explore how context and language work together to communicate ideas.",
      example:
        "Context can change how the same sentence is understood.",
      duration: "15 min"
    }

  };


  return (
    lessons[subject] ||
    lessons.Physics
  );

}


function renderLesson() {

  const lesson =
    getLesson();


  document.getElementById(
    "lessonTag"
  ).textContent =
    profile.subjects?.[0] ||
    "Physics";


  document.getElementById(
    "lessonTitle"
  ).textContent =
    lesson.title;


  document.getElementById(
    "lessonDescription"
  ).textContent =
    lesson.description;


  document.getElementById(
    "lessonDuration"
  ).textContent =
    lesson.duration;


  const completed =
    profile.progress?.lessons || 0;


  const percentage =
    completed > 0
      ? 100
      : 0;


  document.getElementById(
    "lessonProgress"
  ).style.width =
    `${percentage}%`;


  document.getElementById(
    "lessonProgressText"
  ).textContent =
    `${percentage}% complete`;

}


/* =========================================================
   START LESSON
========================================================= */

function startLesson() {

  const lesson =
    getLesson();


  document.getElementById(
    "modalLessonTitle"
  ).textContent =
    lesson.title;


  document.getElementById(
    "modalLessonText"
  ).textContent =
    adaptiveExplanation(
      lesson
    );


  document.getElementById(
    "lessonExample"
  ).textContent =
    lesson.example;


  document
    .getElementById("lessonModal")
    .classList.add("active");

}


function adaptiveExplanation(
  lesson
) {

  const styles =
    profile.learning_styles || [];


  if (styles.includes("step")) {

    return `
      Step 1: Understand the core idea.
      Step 2: Identify the important relationships.
      Step 3: Apply the idea to a problem.
    `;

  }


  if (styles.includes("examples")) {

    return `
      ${lesson.description}
      We'll focus on how this concept appears
      in practical situations.
    `;

  }


  if (styles.includes("practice")) {

    return `
      ${lesson.description}
      After the core concept, you'll immediately
      apply it through questions.
    `;

  }


  if (styles.includes("stories")) {

    return `
      ${lesson.description}
      We'll first connect the concept to something
      familiar before introducing the formal version.
    `;

  }


  return lesson.description;

}


function closeLesson() {

  document
    .getElementById("lessonModal")
    .classList.remove("active");

}


/* =========================================================
   COMPLETE LESSON
========================================================= */

async function completeLesson() {

  const progress =
    profile.progress || {
      lessons: 0,
      correct: 0,
      attempted: 0,
      streak: 1
    };


  progress.lessons++;


  const {
    error
  } =
    await supabaseClient
      .from("profiles")
      .update({
        progress
      })
      .eq("id", currentUser.id);


  if (error) {

    toast(
      "Could not save progress."
    );

    return;

  }


  profile.progress =
    progress;


  closeLesson();

  renderDashboard();

  toast(
    "Lesson completed."
  );

}


/* =========================================================
   STATS
========================================================= */

function renderStats() {

  const progress =
    profile.progress || {};


  const lessons =
    progress.lessons || 0;


  const correct =
    progress.correct || 0;


  const attempted =
    progress.attempted || 0;


  const accuracy =
    attempted
      ? Math.round(
          correct /
          attempted *
          100
        )
      : 0;


  document.getElementById(
    "lessonsCompleted"
  ).textContent =
    lessons;


  document.getElementById(
    "accuracy"
  ).textContent =
    `${accuracy}%`;


  document.getElementById(
    "streak"
  ).textContent =
    progress.streak || 1;

}


/* =========================================================
   CUSTOMIZATION
========================================================= */

const interests = [
  "anime",
  "gaming",
  "superheroes",
  "cars",
  "music",
  "sports",
  "technology",
  "art"
];


const styles = [
  "visual",
  "examples",
  "step",
  "stories",
  "practice",
  "mixed"
];


function openCustomization() {

  customization = {

    interests:
      [...(profile.interests || [])],

    learningStyles:
      [...(profile.learning_styles || [])]

  };


  renderCustomization();


  document
    .getElementById(
      "customizationModal"
    )
    .classList.add("active");

}


function closeCustomization() {

  document
    .getElementById(
      "customizationModal"
    )
    .classList.remove("active");

}


function renderCustomization() {

  const interestContainer =
    document.getElementById(
      "interestOptions"
    );


  const styleContainer =
    document.getElementById(
      "styleOptions"
    );


  interestContainer.innerHTML = "";

  styleContainer.innerHTML = "";


  interests.forEach(item => {

    const button =
      document.createElement("button");


    button.textContent =
      formatName(item);


    button.classList.toggle(
      "selected",
      customization.interests.includes(item)
    );


    button.onclick = () => {

      toggleArray(
        customization.interests,
        item
      );

      button.classList.toggle(
        "selected"
      );

    };


    interestContainer.appendChild(
      button
    );

  });


  styles.forEach(item => {

    const button =
      document.createElement("button");


    button.textContent =
      formatName(item);


    button.classList.toggle(
      "selected",
      customization.learningStyles.includes(item)
    );


    button.onclick = () => {

      toggleArray(
        customization.learningStyles,
        item
      );

      button.classList.toggle(
        "selected"
      );

    };


    styleContainer.appendChild(
      button
    );

  });

}


function toggleArray(
  array,
  value
) {

  const index =
    array.indexOf(value);


  if (index === -1) {

    array.push(value);

  } else {

    array.splice(
      index,
      1
    );

  }

}


async function saveCustomization() {

  const {
    error
  } =
    await supabaseClient
      .from("profiles")
      .update({

        interests:
          customization.interests,

        learning_styles:
          customization.learningStyles

      })
      .eq("id", currentUser.id);


  if (error) {

    console.error(error);

    toast(
      "Could not save customization."
    );

    return;

  }


  profile.interests =
    customization.interests;


  profile.learning_styles =
    customization.learningStyles;


  closeCustomization();

  renderDashboard();

  toast(
    "Experience updated."
  );

}


/* =========================================================
   BACKUP ID
========================================================= */

function showBackupId() {

  if (!profile?.backup_id) {

    toast(
      "Backup ID unavailable."
    );

    return;

  }


  document.getElementById(
    "backupCode"
  ).textContent =
    profile.backup_id;


  document
    .getElementById("backupModal")
    .classList.add("active");


  toggleUserMenu(false);

}


function closeBackupModal() {

  document
    .getElementById("backupModal")
    .classList.remove("active");

}


async function copyBackupId() {

  await navigator.clipboard.writeText(
    profile.backup_id
  );


  toast(
    "Backup ID copied."
  );

}


/* =========================================================
   RECOVERY
========================================================= */

document
  .getElementById("recoverForm")
  .addEventListener(
    "submit",
    recoverAccount
  );


async function recoverAccount(event) {

  event.preventDefault();


  const backupId =
    document
      .getElementById("backupId")
      .value
      .trim()
      .toUpperCase();


  const newPassword =
    document
      .getElementById("recoveryPassword")
      .value;


  if (newPassword.length < 8) {

    toast(
      "New password must be at least 8 characters."
    );

    return;

  }


  const result =
    document.getElementById(
      "recoveryResult"
    );


  result.textContent =
    "Checking backup ID...";


  try {

    const {
      data,
      error
    } =
      await supabaseClient.functions.invoke(
        "recover-account",
        {
          body: {
            backupId,
            newPassword
          }
        }
      );


    if (error) {

      throw error;

    }


    if (!data?.success) {

      throw new Error(
        data?.message ||
        "Recovery failed."
      );

    }


    result.innerHTML = `
      Account recovered.<br>
      Username:
      <strong>${escapeHtml(data.username)}</strong>
    `;


    toast(
      "Account recovered."
    );


    document.getElementById(
      "loginUsername"
    ).value =
      data.username;


    showPanel("login");


  } catch (error) {

    console.error(error);

    result.textContent =
      "That backup ID could not be verified.";

  }

}


/* =========================================================
   LOGOUT
========================================================= */

async function logout() {

  await supabaseClient.auth.signOut();

  currentUser = null;

  profile = null;

  showAuth();

  showPanel("login");

  toggleUserMenu(false);

  toast(
    "Signed out."
  );

}


/* =========================================================
   THEME
========================================================= */

function setupTheme() {

  const saved =
    localStorage.getItem(
      "learnly_theme"
    );


  if (saved === "dark") {

    document.body.classList.add(
      "dark"
    );

  }


  document
    .getElementById("themeButton")
    .addEventListener(
      "click",
      () => {

        document.body.classList.toggle(
          "dark"
        );


        localStorage.setItem(
          "learnly_theme",

          document.body.classList.contains(
            "dark"
          )
            ? "dark"
            : "light"
        );

      }
    );

}


function applyTheme() {

  const interests =
    profile?.interests || [];


  let theme =
    "#626cff";


  if (interests.includes("anime")) {

    theme =
      "#8b78ff";

  }

  else if (
    interests.includes("gaming")
  ) {

    theme =
      "#6378ff";

  }

  else if (
    interests.includes("cars")
  ) {

    theme =
      "#ff6b5f";

  }

  else if (
    interests.includes("music")
  ) {

    theme =
      "#d65cff";

  }

  else if (
    interests.includes("sports")
  ) {

    theme =
      "#46a97b";

  }

  else if (
    interests.includes("technology")
  ) {

    theme =
      "#4e9dff";

  }


  document.documentElement.style
    .setProperty(
      "--theme",
      theme
    );

}


/* =========================================================
   USER MENU
========================================================= */

function toggleUserMenu(
  force
) {

  const menu =
    document.getElementById(
      "userMenu"
    );


  if (typeof force === "boolean") {

    menu.classList.toggle(
      "active",
      force
    );

    return;

  }


  menu.classList.toggle(
    "active"
  );

}


/* =========================================================
   HELPERS
========================================================= */

function formatName(value) {

  if (!value) return "";

  return value
    .charAt(0)
    .toUpperCase() +
    value.slice(1);

}


function escapeHtml(value) {

  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

}


function setLoading(
  form,
  loading
) {

  const button =
    form.querySelector(
      "button[type='submit']"
    );


  if (!button) return;


  button.disabled =
    loading;


  button.dataset.originalText ||=
    button.innerHTML;


  button.innerHTML =
    loading
      ? "Please wait..."
      : button.dataset.originalText;

}


function readableAuthError(
  error
) {

  const message =
    error?.message || "";


  if (
    message.toLowerCase()
      .includes("already registered")
  ) {

    return "That username is already taken.";

  }


  return message ||
    "Something went wrong.";

}


function toast(message) {

  const element =
    document.getElementById(
      "toast"
    );


  element.textContent =
    message;


  element.classList.add(
    "show"
  );


  clearTimeout(
    toast.timer
  );


  toast.timer =
    setTimeout(() => {

      element.classList.remove(
        "show"
      );

    }, 2600);

}


/* =========================================================
   GLOBAL EVENTS
========================================================= */

window.showPanel =
  showPanel;

window.openSubjectModal =
  openSubjectModal;

window.closeSubjectModal =
  closeSubjectModal;

window.addSubject =
  addSubject;

window.startLesson =
  startLesson;

window.closeLesson =
  closeLesson;

window.completeLesson =
  completeLesson;

window.openCustomization =
  openCustomization;

window.closeCustomization =
  closeCustomization;

window.saveCustomization =
  saveCustomization;

window.showBackupId =
  showBackupId;

window.closeBackupModal =
  closeBackupModal;

window.copyBackupId =
  copyBackupId;

window.logout =
  logout;

window.toggleUserMenu =
  toggleUserMenu;