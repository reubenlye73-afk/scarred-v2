import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://vwaxehfjvudjmnxxboxr.supabase.co";
const SUPABASE_ANON_KEY = "PASTE_YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY_HERE";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const form = document.querySelector("#signup-form");
const message = document.querySelector("#message");
const submitButton = form.querySelector(".signup-button");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "";
  submitButton.disabled = true;
  submitButton.textContent = "Creating account…";

  const email = form.email.value.trim();
  const password = form.password.value;

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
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
    submitButton.textContent = "Create account";
  }
});
