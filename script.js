import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabase = createClient(
  "https://vwaxehfjvudjmnxxboxr.supabase.co",
  "sb_publishable_5J4-LLbsamFy_4CQsh0s6w_XKhboD0y"
);

const form = document.querySelector("#signup-form");
const message = document.querySelector("#signup-message");
const submitButton = form.querySelector(".submit");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "Creating your account…";
  submitButton.disabled = true;

  const username = document.querySelector("#username").value.trim();
  const email = document.querySelector("#email").value.trim();
  const password = document.querySelector("#password").value;

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username }
    }
  });

  if (error) {
    message.textContent = error.message;
  } else {
    message.textContent =
      "Account created. Check your email for a confirmation link.";
    form.reset();
  }

  submitButton.disabled = false;
});
