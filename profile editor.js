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

function setStatus(text) {
  if (status) status.textContent = text;
}

function applyBodyColor(color) {
  if (!model?.model) return;

  const bodyMaterial = model.model.materials.find((material) =>
    /body|torso/i.test(material.name || "")
  );

  if (!bodyMaterial) {
    setStatus('Model loaded, but it has no material named "body" or "torso".');
    return;
  }

  const hex = color.replace("#", "");
  const rgb = [
    parseInt(hex.slice(0, 2), 16) / 255,
    parseInt(hex.slice(2, 4), 16) / 255,
    parseInt(hex.slice(4, 6), 16) / 255,
    1
  ];

  bodyMaterial.pbrMetallicRoughness.setBaseColorFactor(rgb);
  setStatus("Preview updated. Click Save avatar to keep it.");
}

async function start() {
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
    setStatus("Could not load your profile.");
    console.error(profileError);
  }

  const username =
    profile?.username ||
    session.user.user_metadata?.username ||
    session.user.email?.split("@")[0] ||
    "Player";

  document.querySelector("#side-username").textContent = username;
  document.querySelector("#avatar").textContent =
    username.trim().charAt(0).toUpperCase() || "?";

  const savedColor = profile?.avatar_config?.bodyColor;
  if (savedColor && /^#[0-9a-f]{6}$/i.test(savedColor)) {
    bodyColor = savedColor;
    colorPicker.value = savedColor;
  }

  if (model.model) {
    applyBodyColor(bodyColor);
  } else {
    model.addEventListener("load", () => applyBodyColor(bodyColor), {
      once: true
    });
  }

  model.addEventListener("error", () => {
    setStatus("Could not load the model. Check the GLB file path and deployment.");
  });
}

start();

colorPicker.addEventListener("input", () => {
  bodyColor = colorPicker.value;
  applyBodyColor(bodyColor);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!userId) return;

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  setStatus("Saving…");

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_config: { bodyColor } })
    .eq("user_id", userId);

  button.disabled = false;

  if (error) {
    console.error(error);
    setStatus("Could not save. Check your profiles table permissions.");
  } else {
    setStatus("Avatar color saved.");
  }
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.replace("index.html");
});
