const dialog = document.querySelector("#action-dialog");
const form = document.querySelector("#action-form");
const title = document.querySelector("#dialog-title");
const description = document.querySelector("#dialog-description");
const status = document.querySelector("#dialog-status");

const causes = ["Food & supplies", "Learning support", "Safe shelter", "Other support"];
const causeOptions = causes.map((cause) => `<option>${cause}</option>`).join("");
const contactFields = `
  <label>Your name <input name="name" autocomplete="name" required maxlength="100"></label>
  <label>Email or phone <input name="contact" required maxlength="150" placeholder="How we can reach you"></label>`;
const forms = {
  request: {
    title: "Request help",
    description: "Share a little about the support you need. Use your general area, without a full address.",
    fields: `${contactFields}
      <label>Type of support <select name="cause" required><option value="">Choose an area</option>${causeOptions}</select></label>
      <label>General area <input name="area" required maxlength="120" placeholder="Town or neighborhood"></label>
      <label>What do you need? <textarea name="details" required maxlength="1000" placeholder="Describe the support you are looking for"></textarea></label>`,
    submit: "Save help request"
  },
  give: {
    title: "Offer a donation",
    description: "Give through PayPal or save a pledge of supplies in the website preview.",
    fields: `<a class="paypal-link" href="https://paypal.me/blackangelfund" target="_blank" rel="noopener noreferrer">Donate with PayPal <span aria-hidden="true">↗</span></a>
      <p class="form-note">PayPal opens in a new tab. Check the recipient name before sending.</p>
      <div class="form-divider">Or save a pledge</div>
      ${contactFields}
      <label>Support area <select name="cause" required><option value="">Choose an area</option>${causeOptions}</select></label>
      <label>What would you like to offer? <textarea name="pledge" required maxlength="500" placeholder="For example, a donation amount and currency, or food supplies"></textarea></label>`,
    submit: "Save donation pledge"
  },
  volunteer: {
    title: "Become a volunteer",
    description: "Tell us how you would like to help the community.",
    fields: `${contactFields}
      <label>General area <input name="area" required maxlength="120" placeholder="Town or neighborhood"></label>
      <label>Skills or interests <textarea name="skills" required maxlength="700" placeholder="For example, tutoring, sorting supplies or transport"></textarea></label>`,
    submit: "Save volunteer details"
  },
  story: {
    title: "Add a story",
    description: "Share an update about community support. Avoid private details and only share stories with permission.",
    fields: `<label>Story title <input name="title" required maxlength="100" placeholder="Give your story a title"></label>
      <label>Display name <input name="author" maxlength="80" placeholder="Optional, or leave anonymous"></label>
      <label>Story <textarea name="story" required maxlength="2000" placeholder="Write your story or update"></textarea></label>
      <label>Photo (optional) <input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>
      <label class="consent"><input type="checkbox" name="permission" required> I have permission to share this story and any photo.</label>`,
    submit: "Save story to preview"
  }
};
let activeType = "";

function renderStories() {
  const list = document.querySelector("#story-list");
  let stories = [];
  try {
    stories = JSON.parse(localStorage.getItem("blackAngleFundStories") || "[]");
  } catch {
    // The empty state remains available when storage is disabled.
  }
  list.replaceChildren();
  if (!Array.isArray(stories) || !stories.length) {
    const empty = document.createElement("p");
    empty.className = "empty-stories";
    empty.textContent = "No stories have been added in this browser yet.";
    list.append(empty);
    return;
  }
  stories.forEach((story) => {
    const card = document.createElement("article");
    card.className = "story-card";
    const label = document.createElement("small");
    label.textContent = `Community story · ${story.author || "Anonymous"}`;
    const heading = document.createElement("h3");
    heading.textContent = story.title;
    const text = document.createElement("p");
    text.textContent = story.story;
    if (typeof story.photo === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(story.photo)) {
      const photo = document.createElement("img");
      photo.src = story.photo;
      photo.alt = "Photo shared with this story";
      card.append(photo);
    }
    card.append(label, heading, text);
    list.append(card);
  });
}

function openForm(type, cause) {
  const content = forms[type];
  if (!content) return;
  activeType = type;
  title.textContent = content.title;
  description.textContent = content.description;
  form.innerHTML = `${content.fields}
    <p class="form-note">Preview only. These details are saved in this browser and are not sent to a charity team.</p>
    <button class="button button-primary" type="submit">${content.submit} <span aria-hidden="true">→</span></button>`;
  if (cause && form.elements.cause) form.elements.cause.value = cause;
  form.hidden = false;
  status.hidden = true;
  status.textContent = "";
  dialog.showModal();
}

document.addEventListener("click", (event) => {
  const causeButton = event.target.closest("[data-cause]");
  const actionButton = event.target.closest("[data-open]");
  if (causeButton) openForm("request", causeButton.dataset.cause);
  else if (actionButton) openForm(actionButton.dataset.open);
});
document.querySelector(".close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
function readStoryPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.size) return resolve("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 1024 * 1024) {
      return reject(new Error("Choose a JPG, PNG or WebP photo under 1 MB."));
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("The photo could not be read."));
    reader.readAsDataURL(file);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const entry = { type: activeType, ...Object.fromEntries(new FormData(form)), createdAt: new Date().toISOString() };
  try {
    if (activeType === "story") {
      const photo = await readStoryPhoto(form.elements.photo.files[0]);
      const stories = JSON.parse(localStorage.getItem("blackAngleFundStories") || "[]");
      stories.unshift({ title: entry.title, author: entry.author, story: entry.story, photo });
      localStorage.setItem("blackAngleFundStories", JSON.stringify(stories));
      renderStories();
      form.hidden = true;
      status.hidden = false;
      status.textContent = "Story added to this browser’s preview. Close this window to see it in Stories.";
      return;
    }
    const entries = JSON.parse(localStorage.getItem("openHandsPreview") || "[]");
    entries.push(entry);
    localStorage.setItem("openHandsPreview", JSON.stringify(entries));
    form.hidden = true;
    status.hidden = false;
    status.textContent = "Saved in this browser for the preview. No request or payment has been sent.";
  } catch (error) {
    status.hidden = false;
    status.textContent = error.message || "This browser could not save the preview. Please check its storage settings.";
  }
});

renderStories();
