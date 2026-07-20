<script>
  import {
    cardsForStudy,
    createId,
    deleteCard,
    listSubjects,
    loadCards,
    loadLastSubject,
    normalizeCard,
    readImageAsDataUrl,
    saveCards,
    saveLastSubject,
    countInPile,
    setCardResult,
  } from './lib/storage.js'
  import SideEditor from './lib/SideEditor.svelte'

  let view = $state('create')
  let cards = $state(loadCards())
  let status = $state('')

  let subject = $state(loadLastSubject())
  let frontText = $state('')
  let backText = $state('')
  let frontImage = $state(/** @type {string | null} */ (null))
  let backImage = $state(/** @type {string | null} */ (null))

  let studyIndex = $state(0)
  let showingFront = $state(true)
  let studySubject = $state('')
  let studyPile = $state(/** @type {import('./lib/storage.js').StudyPile} */ ('unanswered'))

  let frontFileInput = $state(/** @type {HTMLInputElement | null} */ (null))
  let backFileInput = $state(/** @type {HTMLInputElement | null} */ (null))

  const subjects = $derived(listSubjects(cards))
  const studyDeck = $derived(
    studySubject ? cardsForStudy(cards, studySubject, studyPile) : [],
  )
  const currentCard = $derived(studyDeck[studyIndex] ?? null)

  function clearCardFields() {
  const pileLabels = {
    unanswered: 'Unanswered',
    wrong: 'Wrong',
    correct: 'Correct',
  }

  function clearForm() {
    subject = ''
    frontText = ''
    backText = ''
    frontImage = null
    backImage = null
  }

  function clearForm() {
    subject = ''
    clearCardFields()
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
    const trimmedSubject = subject.trim()
    const frontOk = frontText.trim() || frontImage
    const backOk = backText.trim() || backImage

    if (!trimmedSubject) {
      status = 'Enter a subject before saving.'
      return
    }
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
        subject: trimmedSubject,
        frontText: frontText.trim(),
        backText: backText.trim(),
        frontImage,
        backImage,
      }),
    ]
    cards = next
    saveCards(next)
    saveLastSubject(trimmedSubject)
    clearCardFields()
    const inSubject = next.filter((card) => card.subject === trimmedSubject).length
    status = `Saved to ${trimmedSubject}. ${inSubject} card${inSubject === 1 ? '' : 's'} in this subject.`
  }

  function openStudy() {
    cards = loadCards()
    const availableSubjects = listSubjects(cards)
    if (availableSubjects.length === 0) {
      status = 'Create a flashcard first.'
      view = 'create'
      return
    }
    if (!availableSubjects.includes(studySubject)) {
      studySubject = availableSubjects[0]
    }
    const deck = cardsForStudy(cards, studySubject, studyPile)
    studyIndex = Math.min(studyIndex, Math.max(deck.length - 1, 0))
    showingFront = true
    status = ''
    view = 'study'
  }

  function onStudySubjectChange() {
    studyIndex = 0
    showingFront = true
    status = ''
  }

  /** @param {import('./lib/storage.js').StudyPile} pile */
  function selectPile(pile) {
    studyPile = pile
    studyIndex = 0
    showingFront = true
    status = ''
  }

  /** @param {import('./lib/storage.js').StudyResult} result */
  function markResult(result) {
    if (!currentCard) return

    const next = setCardResult(cards, currentCard.id, result)
    cards = next
    saveCards(next)

    const deck = cardsForStudy(next, studySubject, studyPile)
    if (deck.length === 0) {
      studyIndex = 0
      showingFront = true
      status =
        result === 'correct'
          ? 'Marked correct. This pile is now empty.'
          : 'Marked wrong. This pile is now empty.'
      return
    }

    studyIndex = Math.min(studyIndex, deck.length - 1)
    showingFront = true
    status =
      result === 'correct'
        ? 'Marked correct — moved to the correct pile.'
        : 'Marked wrong — moved to the wrong pile.'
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

    const deck = cardsForStudy(next, studySubject, studyPile)
    if (deck.length === 0) {
      studyIndex = 0
      showingFront = true
      status =
        cards.length === 0
          ? 'Deck is empty. Create a card to study.'
          : `No ${pileLabels[studyPile].toLowerCase()} cards left in ${studySubject}.`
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
        <p class="field-hint">Stays filled while you add more cards to the same subject.</p>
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
        <button type="button" class="ghost" onclick={clearCardFields}>Clear card</button>
        <button type="button" class="ghost" onclick={clearForm}>New subject</button>
        {#if status}
          <p class="status">{status}</p>
        {/if}
      </div>
    </section>
  {:else}
    <section class="study">
      <label class="field subject-filter">
        <span>Subject</span>
        <select bind:value={studySubject} onchange={onStudySubjectChange}>
          {#each subjects as name}
            <option value={name}>{name}</option>
          {/each}
        </select>
      </label>

      <div class="pile-picker">
        <span class="pile-label">Pile</span>
        <div class="pile-buttons" role="group" aria-label="Study pile">
          <button
            type="button"
            class:active={studyPile === 'unanswered'}
            onclick={() => selectPile('unanswered')}
          >
            Unanswered ({countInPile(cards, studySubject, 'unanswered')})
          </button>
          <button
            type="button"
            class="wrong-pile"
            class:active={studyPile === 'wrong'}
            onclick={() => selectPile('wrong')}
          >
            Wrong ({countInPile(cards, studySubject, 'wrong')})
          </button>
          <button
            type="button"
            class="correct-pile"
            class:active={studyPile === 'correct'}
            onclick={() => selectPile('correct')}
          >
            Correct ({countInPile(cards, studySubject, 'correct')})
          </button>
        </div>
      </div>

      {#if currentCard}
        <p class="meta">
          Card {studyIndex + 1} of {studyDeck.length}
          · {studySubject}
          · {pileLabels[studyPile]} pile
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

        {#if !showingFront}
          <div class="actions grade-row">
            <button type="button" class="success" onclick={() => markResult('correct')}>
              Got it
            </button>
            <button type="button" class="miss" onclick={() => markResult('wrong')}>
              Missed it
            </button>
          </div>
        {:else}
          <p class="grade-hint">Flip the card to mark your answer.</p>
        {/if}

        <div class="actions delete-row">
          <button type="button" class="danger" onclick={deleteCurrentCard}>
            Delete card
          </button>
          {#if status}
            <p class="status">{status}</p>
          {/if}
        </div>
      {:else}
        <p class="empty">
          No {pileLabels[studyPile].toLowerCase()} cards in {studySubject} yet.
        </p>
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

  .field-hint {
    margin: 0;
    color: var(--muted);
    font-size: 0.85rem;
  }

  .subject-filter {
    margin-bottom: 1rem;
    max-width: 20rem;
  }

  .pile-picker {
    display: grid;
    gap: 0.45rem;
    margin-bottom: 1rem;
  }

  .pile-label {
    color: var(--muted);
    font-size: 0.92rem;
  }

  .pile-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.55rem;
  }

  .pile-buttons button {
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 0.6rem 1rem;
    background: #fff;
    color: var(--ink);
  }

  .pile-buttons button.active {
    border-color: var(--ink);
    background: var(--ink);
    color: white;
  }

  .pile-buttons .wrong-pile.active {
    border-color: #c0392b;
    background: #c0392b;
  }

  .pile-buttons .correct-pile.active {
    border-color: #1e8449;
    background: #1e8449;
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

  .success,
  .miss {
    border-radius: 999px;
    padding: 0.7rem 1.15rem;
    border: 0;
  }

  .success {
    background: #1e8449;
    color: white;
  }

  .miss {
    background: #c0392b;
    color: white;
  }

  .grade-row {
    margin-top: 0.75rem;
  }

  .grade-hint {
    margin: 0.75rem 0 0;
    color: var(--muted);
    font-size: 0.92rem;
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
