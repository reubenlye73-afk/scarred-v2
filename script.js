const SUPABASE_URL = "https://vwaxehfjvudjmnxxboxr.supabase.co";
const SUPABASE_ANON_KEY =
  "sb_publishable_5J4-LLbsamFy_4CQsh0s6w_XKhboD0y";
const HOME_PAGE = "home.html";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const signupPanel = document.querySelector("#signup-panel");
const loginPanel = document.querySelector("#login-panel");
const message = document.querySelector("#message");

// Supabase saves the session in the browser. If the user is already signed in,
// send them straight to the game page.
db.auth.getSession().then(({ data, error }) => {
  if (error) {
    setMessage(error.message);
    return;
  }

  if (data.session) {
    window.location.replace(HOME_PAGE);
  }
});

function setMessage(text) {
  message.textContent = text;
}

function setBusy(form, busy) {
  const button = form.querySelector('button[type="submit"]');
  button.disabled = busy;
  button.textContent = busy ? "Please wait…" : button.dataset.label;
}

document.querySelectorAll('button[type="submit"]').forEach((button) => {
  button.dataset.label = button.textContent;
});

document.querySelector("#show-login").addEventListener("click", () => {
  signupPanel.hidden = true;
  loginPanel.hidden = false;
  setMessage("");
});

document.querySelector("#show-signup").addEventListener("click", () => {
  loginPanel.hidden = true;
  signupPanel.hidden = false;
  setMessage("");
});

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

  // When email confirmation is disabled, signup usually returns a session.
  if (signupData.session) {
    window.location.replace(HOME_PAGE);
  } else {
    setMessage("Account created. Check your email to confirm your account.");
  }
});

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const data = new FormData(form);

  setBusy(form, true);
  setMessage("");

  const { error } = await db.auth.signInWithPassword({
    email: String(data.get("email")).trim(),
    password: String(data.get("password"))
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

  const { error } = await db.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/${HOME_PAGE}`
    }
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
