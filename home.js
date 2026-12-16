import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vwaxehfjvudjmnxxboxr.supabase.co";
const SUPABASE_ANON_KEY =
  "sb_publishable_5J4-LLbsamFy_4CQsh0s6w_XKhboD0y";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const status = document.querySelector("#avatar-status");
const colorPicker = document.querySelector("#body-color");
const avatarForm = document.querySelector("#avatar-form");
const avatarModel = document.querySelector("#avatar-model");

let currentUserId = null;
let currentColor = "#FF8B63";

function setAvatarStatus(text) {
  if (status) status.textContent = text;
}

function hexToRgb(color) {
  const hex = color.replace("#", "");
  return [
    parseInt(hex.slice(0, 2), 16) / 255,
    parseInt(hex.slice(2, 4), 16) / 255,
    parseInt(hex.slice(4, 6), 16) / 255
  ];
}

function applyBodyColor(color) {
  if (!avatarModel?.model) return false;

  const bodyMaterial = avatarModel.model.materials.find((material) =>
    /body|torso/i.test(material.name || "")
  );

  if (!bodyMaterial) {
    setAvatarStatus(
      'Preview loaded, but no material named "body" or "torso" was found in the model.'
    );
    return false;
  }

  bodyMaterial.pbrMetallicRoughness.setBaseColorFactor([
    ...hexToRgb(color),
    1
  ]);

  return true;
}

async function loadProfile(user) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("username, avatar_config")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Could not load profile:", error);
  }

  const username =
    profile?.username ||
    user.user_metadata?.username ||
    user.email?.split("@")[0] ||
    "Player";

  const role = user.app_metadata?.role === "owner" ? "Owner" : "Member";

  const pageUsername = document.querySelector("#page-username");
  const sideUsername = document.querySelector("#side-username");
  const avatarInitial = document.querySelector("#avatar");
  const roleLabel = document.querySelector(".user-details span");

  if (pageUsername) pageUsername.textContent = username;
  if (sideUsername) sideUsername.textContent = username;
  if (avatarInitial) {
    avatarInitial.textContent = username.trim().charAt(0).toUpperCase() || "?";
  }
  if (roleLabel) roleLabel.textContent = role;

  const savedColor = profile?.avatar_config?.bodyColor;

  if (savedColor && /^#[0-9a-f]{6}$/i.test(savedColor)) {
    currentColor = savedColor;
    if (colorPicker) colorPicker.value = savedColor;
  }

  if (avatarModel) {
    avatarModel.addEventListener(
      "load",
      () => applyBodyColor(currentColor),
      { once: true }
    );
  }
}

async function startHomePage() {
  const { data, error } = await supabase.auth.getSession();
  const session = data?.session;

  if (error || !session) {
    window.location.replace("index.html");
    return;
  }

  currentUserId = session.user.id;
  await loadProfile(session.user);
}

startHomePage();

document.querySelector("#sign-out")?.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Could not sign out:", error);
    return;
  }

  window.location.replace("index.html");
});

colorPicker?.addEventListener("input", () => {
  currentColor = colorPicker.value;
  applyBodyColor(currentColor);
});

avatarForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUserId) {
    setAvatarStatus("You must be signed in to save your avatar.");
    return;
  }

  const saveButton = avatarForm.querySelector('button[type="submit"]');
  if (saveButton) saveButton.disabled = true;

  setAvatarStatus("Saving…");

  const { error } = await supabase
    .from("profiles")
    .update({
      avatar_config: {
        bodyColor: currentColor
      }
    })
    .eq("user_id", currentUserId);

  if (saveButton) saveButton.disabled = false;

  if (error) {
    console.error("Could not save avatar:", error);
    setAvatarStatus("Could not save. Check your profile table permissions.");
    return;
  }

  setAvatarStatus("Avatar color saved.");
});
