import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabase = createClient(
  "https://vwaxehfjvudjmnxxboxr.supabase.co",
  "sb_publishable_5J4-LLbsamFy_4CQsh0s6w_XKhboD0y"
);

const model = document.querySelector("#avatar-model");
const colorPicker = document.querySelector("#body-color");
const form = document.querySelector("#avatar-form");
const status = document.querySelector("#avatar-status");

let userId = null;
let bodyColor = "#FF8B63";
let bodyMaterials = [];

function setStatus(text) {
  if (status) status.textContent = text;
}

function findBodyMaterials() {
  if (!model?.model) return [];

  const materials = model.model.materials;

  // Show exact material names in the browser console for troubleshooting.
  console.table(
    materials.map((material, index) => ({
      index,
      name: material.name || "(unnamed)"
    }))
  );

  return materials.filter((material) =>
    /body|torso|chest/i.test(material.name || "")
  );
}

function applyBodyColor(color) {
  if (!model?.model) {
    setStatus("Waiting for the model to load…");
    return;
  }

  if (!bodyMaterials.length) {
    bodyMaterials = findBodyMaterials();
  }

  if (!bodyMaterials.length) {
    setStatus(
      'Model loaded, but no body material was found. Open the browser console to see the material names.'
    );
    return;
  }

  for (const material of bodyMaterials) {
    material.pbrMetallicRoughness.setBaseColorFactor(color);
  }

  setStatus("Preview updated. Click Save avatar to keep it.");
}

model?.addEventListener("load", () => {
  bodyMaterials = findBodyMaterials();
  applyBodyColor(bodyColor);
});

model?.addEventListener("error", () => {
  setStatus("Model failed to load. Check that the GLB path is correct.");
});

async function startProfilePage() {
  const { data, error } = await supabase.auth.getSession();
  const session = data?.session;

  if (error || !session) {
    window.location.replace("index.html");
    return;
  }

  userId = session.user.id;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("username, avatar_config")
    .eq("user_id", userId)
    .maybeSingle();

  if (profileError) {
    console.error("Could not load profile:", profileError);
    setStatus("Could not load your saved profile settings.");
  }

  const username =
    profile?.username ||
    session.user.user_metadata?.username ||
    session.user.email?.split("@")[0] ||
    "Player";

  const usernameElement = document.querySelector("#side-username");
  const avatarElement = document.querySelector("#avatar");
  const roleElement = document.querySelector(".user-details span");

  if (usernameElement) usernameElement.textContent = username;
  if (avatarElement) {
    avatarElement.textContent = username.trim().charAt(0).toUpperCase() || "?";
  }
  if (roleElement) {
    roleElement.textContent =
      session.user.app_metadata?.role === "owner" ? "Owner" : "Member";
  }

  const savedColor = profile?.avatar_config?.bodyColor;

  if (savedColor && /^#[0-9a-f]{6}$/i.test(savedColor)) {
    bodyColor = savedColor;
    if (colorPicker) colorPicker.value = savedColor;
  }

  // The model may already have loaded while the profile request was running.
  if (model?.model) {
    bodyMaterials = findBodyMaterials();
    applyBodyColor(bodyColor);
  } else {
    setStatus("Loading avatar…");
  }
}

startProfilePage();

colorPicker?.addEventListener("input", () => {
  bodyColor = colorPicker.value;
  applyBodyColor(bodyColor);
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!userId) {
    setStatus("You must be signed in to save your avatar.");
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  setStatus("Saving…");

  const { error } = await supabase
    .from("profiles")
    .update({
      avatar_config: { bodyColor }
    })
    .eq("user_id", userId);

  if (button) button.disabled = false;

  if (error) {
    console.error("Could not save avatar:", error);
    setStatus("Could not save. Check your profiles table permissions.");
    return;
  }

  setStatus("Avatar color saved.");
});

document.querySelector("#sign-out")?.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Could not sign out:", error);
