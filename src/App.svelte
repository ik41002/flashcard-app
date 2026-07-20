<script>
  import {
    cardsForStudy,
    createId,
    deleteCard,
    listSubjects,
    loadCards,
    normalizeCard,
    readImageAsDataUrl,
    saveCards,
  } from './lib/storage.js'
  import SideEditor from './lib/SideEditor.svelte'

  let view = $state('create')
  let cards = $state(loadCards())
  let status = $state('')

  let subject = $state('')
  let frontText = $state('')
  let backText = $state('')
  let frontImage = $state(/** @type {string | null} */ (null))
  let backImage = $state(/** @type {string | null} */ (null))

  let studyIndex = $state(0)
  let showingFront = $state(true)
  let subjectFilter = $state('all')

  let frontFileInput = $state(/** @type {HTMLInputElement | null} */ (null))
  let backFileInput = $state(/** @type {HTMLInputElement | null} */ (null))

  const subjects = $derived(listSubjects(cards))
  const studyDeck = $derived(cardsForStudy(cards, subjectFilter))
  const currentCard = $derived(studyDeck[studyIndex] ?? null)

  function clearForm() {
    subject = ''
    frontText = ''
    backText = ''
    frontImage = null
    backImage = null
  }

  /**
   * @param {'front' | 'back'} side
   * @param {Event} event
   */
  async function onImageSelected(side, event) {
    const input = /** @type {HTMLInputElement} */ (event.currentTarget)
    const file = input.files?.[0]
    if (!file) return

    try {
      const dataUrl = await readImageAsDataUrl(file)
      if (side === 'front') frontImage = dataUrl
      else backImage = dataUrl
    } catch {
      status = 'Could not read that image.'
    } finally {
      input.value = ''
    }
  }

  function saveCard() {
    const frontOk = frontText.trim() || frontImage
    const backOk = backText.trim() || backImage

    if (!frontOk) {
      status = 'Add text or an image on the front.'
      return
    }
    if (!backOk) {
      status = 'Add text or an image on the back.'
      return
    }

    const next = [
      ...cards,
      normalizeCard({
        id: createId(),
        subject: subject.trim(),
        frontText: frontText.trim(),
        backText: backText.trim(),
        frontImage,
        backImage,
      }),
    ]
    cards = next
    saveCards(next)
    clearForm()
    status = `Saved. You have ${next.length} card${next.length === 1 ? '' : 's'}.`
  }

  function openStudy() {
    cards = loadCards()
    if (cards.length === 0) {
      status = 'Create a flashcard first.'
      view = 'create'
      return
    }
    if (subjectFilter !== 'all' && !listSubjects(cards).includes(subjectFilter)) {
      subjectFilter = 'all'
    }
    const deck = cardsForStudy(cards, subjectFilter)
    studyIndex = Math.min(studyIndex, Math.max(deck.length - 1, 0))
    showingFront = true
    status = ''
    view = 'study'
  }

  function onSubjectFilterChange() {
    studyIndex = 0
    showingFront = true
  }

  function flip() {
    showingFront = !showingFront
  }

  function nextCard() {
    if (studyDeck.length === 0) return
    studyIndex = (studyIndex + 1) % studyDeck.length
    showingFront = true
  }

  function prevCard() {
    if (studyDeck.length === 0) return
    studyIndex = (studyIndex - 1 + studyDeck.length) % studyDeck.length
    showingFront = true
  }

  function deleteCurrentCard() {
    if (!currentCard) return
    if (!confirm('Delete this flashcard? This cannot be undone.')) return

    const next = deleteCard(cards, currentCard.id)
    cards = next
    saveCards(next)

    const deck = cardsForStudy(next, subjectFilter)
    if (deck.length === 0) {
      studyIndex = 0
      showingFront = true
      status = cards.length === 0 ? 'Deck is empty. Create a card to study.' : 'No cards for this subject.'
      if (cards.length === 0) view = 'create'
      return
    }

    studyIndex = Math.min(studyIndex, deck.length - 1)
    showingFront = true
    status = `Deleted. ${deck.length} card${deck.length === 1 ? '' : 's'} in this view.`
  }
</script>

<main>
  <header>
    <div>
      <p class="eyebrow">Local deck</p>
      <h1>Flashcards</h1>
    </div>
    <nav>
      <button
        type="button"
        class:active={view === 'create'}
        onclick={() => {
          view = 'create'
          status = ''
        }}
      >
        Create
      </button>
      <button type="button" class:active={view === 'study'} onclick={openStudy}>
        Study
      </button>
    </nav>
  </header>

  {#if view === 'create'}
    <section class="create">
      <p class="lede">Enter both sides yourself. Text, image, or both.</p>

      <label class="field subject-field">
        <span>Subject</span>
        <input
          type="text"
          list="subject-suggestions"
          placeholder="e.g. Biology, Spanish, History"
          bind:value={subject}
        />
        <datalist id="subject-suggestions">
          {#each subjects as name}
            <option value={name}></option>
          {/each}
        </datalist>
      </label>

      <div class="editors">
        <SideEditor
          label="Front (question)"
          bind:text={frontText}
          bind:image={frontImage}
          onPickImage={() => frontFileInput?.click()}
          onClearImage={() => (frontImage = null)}
        />
        <SideEditor
          label="Back (answer)"
          bind:text={backText}
          bind:image={backImage}
          onPickImage={() => backFileInput?.click()}
          onClearImage={() => (backImage = null)}
        />
      </div>

      <div class="actions">
        <button type="button" class="primary" onclick={saveCard}>Save card</button>
        <button type="button" class="ghost" onclick={clearForm}>Clear</button>
        {#if status}
          <p class="status">{status}</p>
        {/if}
      </div>
    </section>
  {:else}
    <section class="study">
      <label class="field subject-filter">
        <span>Subject</span>
        <select bind:value={subjectFilter} onchange={onSubjectFilterChange}>
          <option value="all">All subjects</option>
          {#each subjects as name}
            <option value={name}>{name}</option>
          {/each}
        </select>
      </label>

      {#if currentCard}
        <p class="meta">
          Card {studyIndex + 1} of {studyDeck.length}
          · {currentCard.subject}
        </p>
        <p class="side-label">{showingFront ? 'Front' : 'Back'}</p>

        <article
          class="card"
          onclick={flip}
          onkeydown={(e) => e.key === 'Enter' && flip()}
          role="button"
          tabindex="0"
        >
          {#if showingFront ? currentCard.frontImage : currentCard.backImage}
            <img
              src={showingFront ? currentCard.frontImage : currentCard.backImage}
              alt={showingFront ? 'Question image' : 'Answer image'}
            />
          {/if}
          <p>
            {(showingFront ? currentCard.frontText : currentCard.backText) ||
              '(no text)'}
          </p>
        </article>

        <div class="actions">
          <button type="button" class="ghost" onclick={prevCard}>Previous</button>
          <button type="button" class="primary" onclick={flip}>Flip</button>
          <button type="button" class="ghost" onclick={nextCard}>Next</button>
        </div>
        <div class="actions delete-row">
          <button type="button" class="danger" onclick={deleteCurrentCard}>
            Delete card
          </button>
          {#if status}
            <p class="status">{status}</p>
          {/if}
        </div>
      {:else}
        <p class="empty">No cards for this subject yet.</p>
      {/if}
    </section>
  {/if}

  <input
    bind:this={frontFileInput}
    type="file"
    accept="image/*"
    hidden
    onchange={(e) => onImageSelected('front', e)}
  />
  <input
    bind:this={backFileInput}
    type="file"
    accept="image/*"
    hidden
    onchange={(e) => onImageSelected('back', e)}
  />
</main>

<style>
  main {
    width: min(960px, calc(100% - 2rem));
    margin: 0 auto;
    padding: 2rem 0 3rem;
  }

  header {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1.75rem;
  }

  .eyebrow {
    margin: 0 0 0.25rem;
    color: var(--muted);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    font-size: 0.78rem;
  }

  h1 {
    margin: 0;
    font-size: clamp(2.2rem, 5vw, 3.4rem);
    line-height: 1;
    font-weight: 700;
  }

  nav {
    display: flex;
    gap: 0.45rem;
    padding: 0.3rem;
    border-radius: 999px;
    background: color-mix(in srgb, white 70%, var(--bg-accent));
    border: 1px solid var(--line);
  }

  nav button {
    border: 0;
    background: transparent;
    color: var(--muted);
    border-radius: 999px;
    padding: 0.55rem 1rem;
  }

  nav button.active {
    background: var(--ink);
    color: white;
  }

  .lede {
    margin: 0 0 1.2rem;
    color: var(--muted);
    max-width: 36rem;
  }

  .field {
    display: grid;
    gap: 0.4rem;
  }

  .field span {
    color: var(--muted);
    font-size: 0.92rem;
  }

  .subject-field {
    margin-bottom: 1rem;
    max-width: 28rem;
  }

  .subject-filter {
    margin-bottom: 1rem;
    max-width: 20rem;
  }

  .field input,
  .field select {
    width: 100%;
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 0.7rem 0.9rem;
    background: #fff;
    color: var(--ink);
  }

  .field input:focus,
  .field select:focus {
    outline: 2px solid var(--accent-soft);
    border-color: var(--accent);
  }

  .editors {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }

  .empty {
    margin: 1.5rem 0 0;
    color: var(--muted);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.7rem;
    margin-top: 1.2rem;
  }

  .primary,
  .ghost {
    border-radius: 999px;
    padding: 0.7rem 1.15rem;
    border: 0;
  }

  .primary {
    background: var(--accent);
    color: white;
  }

  .ghost {
    background: transparent;
    color: var(--ink);
    border: 1px solid var(--line);
  }

  .danger {
    border-radius: 999px;
    padding: 0.7rem 1.15rem;
    border: 1px solid color-mix(in srgb, #c0392b 35%, var(--line));
    background: transparent;
    color: #a93226;
  }

  .delete-row {
    margin-top: 0.6rem;
  }

  .status {
    margin: 0;
    color: var(--muted);
  }

  .study .meta,
  .study .side-label {
    margin: 0;
  }

  .side-label {
    margin-top: 0.25rem;
    color: var(--muted);
  }

  .card {
    margin-top: 1rem;
    min-height: 320px;
    display: grid;
    place-content: center;
    gap: 1rem;
    padding: 1.5rem;
    text-align: center;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 24px;
    box-shadow: var(--shadow);
    cursor: pointer;
  }

  .card img {
    max-height: 240px;
    margin: 0 auto;
    border-radius: 12px;
    object-fit: contain;
  }

  .card p {
    margin: 0;
    font-size: clamp(1.3rem, 3vw, 1.9rem);
  }

  @media (max-width: 760px) {
    header {
      align-items: start;
      flex-direction: column;
    }

    .editors {
      grid-template-columns: 1fr;
    }
  }
</style>
