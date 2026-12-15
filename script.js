const SUPABASE_URL = "https://vwaxehfjvudjmnxxboxr.supabase.co";
const SUPABASE_ANON_KEY =
  "sb_publishable_5J4-LLbsamFy_4CQsh0s6w_XKhboD0y";
const HOME_PAGE = "home.html";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const signupPanel = document.querySelector("#signup-panel");
const loginPanel = document.querySelector("#login-panel");
const usernamePanel = document.querySelector("#username-panel");
const message = document.querySelector("#message");

function setMessage(text) {
  message.textContent = text;
}

function setBusy(form, busy) {
  const button = form.querySelector('button[type="submit"]');

  if (!button) return;

  if (!button.dataset.label) {
    button.dataset.label = button.textContent;
  }

  button.disabled = busy;
  button.textContent = busy ? "Please wait…" : button.dataset.label;
}

function showUsernamePanel() {
  signupPanel.hidden = true;
  loginPanel.hidden = true;
  usernamePanel.hidden = false;
}

async function routeSignedInUser(session) {
  if (!session) return;

  const { data: profile, error } = await db
    .from("profiles")
    .select("username")
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (error) {
    setMessage("Could not check your profile: " + error.message);
    return;
  }

  if (profile?.username) {
    window.location.replace(HOME_PAGE);
  } else {
    showUsernamePanel();
  }
}

// Check for an existing session, including the return from Google sign-in.
db.auth.getSession().then(({ data, error }) => {
  if (error) {
    setMessage(error.message);
    return;
  }

  if (data.session) {
    routeSignedInUser(data.session);
  }
});

document.querySelector("#show-login").addEventListener("click", () => {
  signupPanel.hidden = true;
  loginPanel.hidden = false;
  usernamePanel.hidden = true;
  setMessage("");
});

document.querySelector("#show-signup").addEventListener("click", () => {
  loginPanel.hidden = true;
  signupPanel.hidden = false;
  usernamePanel.hidden = true;
  setMessage("");
});

async function usernameIsAvailable(username) {
  const { data, error } = await db.rpc("is_username_available", {
    p_username: username
  });

  if (error) throw error;

  return data === true;
}

document.querySelector("#signup-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const data = new FormData(form);
  const username = String(data.get("username")).trim();
  const email = String(data.get("email")).trim();
  const password = String(data.get("password"));

  if (username.length < 3 || username.length > 24) {
    setMessage("Username must be between 3 and 24 characters.");
    return;
  }

  setBusy(form, true);
  setMessage("");

  try {
    if (!(await usernameIsAvailable(username))) {
      setMessage("That username is already taken.");
      setBusy(form, false);
      return;
    }

    const { data: signupData, error } = await db.auth.signUp({
      email,
      password,
      options: {
        data: { username }
      }
    });

    setBusy(form, false);

    if (error) {
      setMessage(error.message);
      return;
    }

    if (signupData.session) {
      await routeSignedInUser(signupData.session);
    } else {
      setMessage("Account created. Check your email to confirm your account.");
    }
  } catch (error) {
    setBusy(form, false);
    setMessage(error.message || "Could not check username availability.");
  }
});

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const data = new FormData(form);

  setBusy(form, true);
  setMessage("");

  const { data: loginData, error } = await db.auth.signInWithPassword({
    email: String(data.get("email")).trim(),
    password: String(data.get("password"))
  });

  setBusy(form, false);

  if (error) {
    setMessage(error.message);
    return;
  }

  await routeSignedInUser(loginData.session);
});

document.querySelector("#username-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const data = new FormData(form);
  const username = String(data.get("username")).trim();

  if (username.length < 3 || username.length > 24) {
    setMessage("Username must be between 3 and 24 characters.");
    return;
  }

  setBusy(form, true);
  setMessage("");

  const { error } = await db.rpc("claim_username", {
    p_username: username
  });

  setBusy(form, false);

  if (error) {
    setMessage(error.message);
    return;
  }

  window.location.replace(HOME_PAGE);
});

async function signInWithGoogle() {
  setMessage("");

  // Return to this page after Google authentication so a new user can choose
  // a username before being sent to home.html.
  const redirectTo = `${window.location.origin}${window.location.pathname}`;

  const { error } = await db.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo }
  });

  if (error) {
    setMessage(error.message);
  }
}

document
  .querySelector("#google-signup")
  .addEventListener("click", signInWithGoogle);

document
  .querySelector("#google-login")
  .addEventListener("click", signInWithGoogle);
