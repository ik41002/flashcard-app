<script>
  let {
    label,
    text = $bindable(''),
    image = $bindable(/** @type {string | null} */ (null)),
    onPickImage,
    onClearImage,
  } = $props()
</script>

<section class="side">
  <h2>{label}</h2>

  <label class="field">
    <span>Text</span>
    <textarea
      rows="6"
      placeholder="Type this side of the card…"
      bind:value={text}
    ></textarea>
  </label>

  <div class="image-row">
    <button type="button" class="secondary" onclick={onPickImage}>Add image</button>
    {#if image}
      <button type="button" class="ghost" onclick={onClearImage}>Remove image</button>
    {/if}
  </div>

  {#if image}
    <div class="preview">
      <img src={image} alt="{label} preview" />
    </div>
  {:else}
    <p class="hint">No image</p>
  {/if}
</section>

<style>
  .side {
    display: grid;
    gap: 0.85rem;
    padding: 1.1rem;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 18px;
    box-shadow: var(--shadow);
  }

  h2 {
    margin: 0;
    font-size: 1.05rem;
    letter-spacing: 0.02em;
  }

  .field {
    display: grid;
    gap: 0.4rem;
  }

  .field span {
    color: var(--muted);
    font-size: 0.92rem;
  }

  textarea {
    width: 100%;
    resize: vertical;
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 0.8rem 0.9rem;
    background: #fff;
    color: var(--ink);
  }

  textarea:focus {
    outline: 2px solid var(--accent-soft);
    border-color: var(--accent);
  }

  .image-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.55rem;
  }

  button {
    border: 0;
    border-radius: 999px;
    padding: 0.55rem 1rem;
  }

  .secondary {
    background: var(--accent);
    color: white;
  }

  .ghost {
    background: transparent;
    color: var(--danger);
    border: 1px solid color-mix(in srgb, var(--danger) 35%, white);
  }

  .preview {
    overflow: hidden;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--bg-accent);
  }

  .preview img {
    width: 100%;
    max-height: 220px;
    object-fit: contain;
    background: #fff;
  }

  .hint {
    margin: 0;
    color: var(--muted);
    font-size: 0.92rem;
  }
</style>
