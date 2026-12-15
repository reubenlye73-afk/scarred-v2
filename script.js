import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://vwaxehfjvudjmnxxboxr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_5J4-LLbsamFy_4CQsh0s6w_XKhboD0y";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const form = document.querySelector("#signup-form");
const message = document.querySelector("#message");
const googleButton = document.querySelector("#google-button");
const submitButton = form.querySelector(".signup-button");

googleButton.addEventListener("click", async () => {
  googleButton.disabled = true;
  message.textContent = "";

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin
    }
  });

  if (error) {
    message.textContent = error.message;
    googleButton.disabled = false;
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "";
  submitButton.disabled = true;
  submitButton.textContent = "Creating account…";

  const username = form.username.value.trim();
  const email = form.email.value.trim();
  const password = form.password.value;

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username }
      }
    });

    if (error) throw error;

    message.textContent = data.session
      ? "Account created. You're signed in."
      : "Account created. Check your email if confirmation is required.";

    form.reset();
  } catch (error) {
    message.textContent = error.message || "Could not create your account.";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Sign Up";
  }
});


