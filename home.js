import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabase = createClient(
  "https://vwaxehfjvudjmnxxboxr.supabase.co",
  "sb_publishable_5J4-LLbsamFy_4CQsh0s6w_XKhboD0y"
);

const { data, error } = await supabase.auth.getSession();
const session = data?.session;

if (error || !session) {
  window.location.replace("index.html");
} else {
  const user = session.user;
  const username =
    user.user_metadata?.username ||
    user.email?.split("@")[0] ||
    "Player";

  const role = user.app_metadata?.role === "owner" ? "Owner" : "Member";

  document.querySelector("#page-username").textContent = username;
  document.querySelector("#side-username").textContent = username;
  document.querySelector("#avatar").textContent =
    username.trim().charAt(0).toUpperCase() || "?";

  const roleLabel = document.querySelector(".user-details span");
  if (roleLabel) roleLabel.textContent = role;
}

document.querySelector("#sign-out").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.replace("index.html");
});
