const api = 'https://jsonplaceholder.typicode.com/posts'
const form = document.querySelector('#post-form')
const titleInput = document.querySelector('#title')
const bodyInput = document.querySelector('#body')
const titleError = document.querySelector('#title-error')
const bodyError = document.querySelector('#body-error')
const publishButton = document.querySelector('#publish')
const postsContainer = document.querySelector('#posts')
const loading = document.querySelector('#loading')
const error = document.querySelector('#error')

let favorites = []

try {
  const saved = JSON.parse(localStorage.getItem('favorite-posts'))
  if (Array.isArray(saved)) {
    favorites = saved.filter(id => Number.isInteger(id))
  }
} catch {
  favorites = []
}

function showError(message) {
  error.textContent = message
  error.hidden = false
}

function updateFavoriteButton(button, id) {
  const active = favorites.includes(id)
  button.classList.toggle('active', active)
  button.textContent = active ? 'В избранном' : 'В избранное'
  button.setAttribute('aria-pressed', active)
}

function createPost(post) {
  const card = document.createElement('article')
  card.className = 'post'

  const title = document.createElement('h3')
  title.textContent = post.title

  const text = document.createElement('p')
  text.textContent = post.body

  const actions = document.createElement('div')
  actions.className = 'actions'

  const favoriteButton = document.createElement('button')
  favoriteButton.type = 'button'
  favoriteButton.dataset.id = post.id
  favoriteButton.dataset.action = 'favorite'
  updateFavoriteButton(favoriteButton, post.id)

  const deleteButton = document.createElement('button')
  deleteButton.type = 'button'
  deleteButton.textContent = 'Удалить'
  deleteButton.dataset.id = post.id
  deleteButton.dataset.action = 'delete'

  actions.append(favoriteButton, deleteButton)
  card.append(title, text, actions)
  return card
}

async function loadPosts() {
  loading.hidden = false
  error.hidden = true
  publishButton.disabled = true

  try {
    const response = await fetch(`${api}?_limit=10`)
    if (!response.ok) {
      throw new Error(`Не удалось загрузить посты (${response.status}).`)
    }

    const posts = await response.json()
    postsContainer.replaceChildren()
    for (const post of posts) {
      postsContainer.append(createPost(post))
    }
  } catch (err) {
    showError(err instanceof TypeError ? 'Ошибка сети. Проверьте подключение к интернету.' : err.message)
  } finally {
    loading.hidden = true
    publishButton.disabled = false
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (publishButton.disabled) {
    return
  }

  const title = titleInput.value.trim()
  const body = bodyInput.value.trim()

  titleError.textContent = title.length < 3 ? 'Введите заголовок не короче 3 символов.' : ''
  bodyError.textContent = body.length < 10 ? 'Введите текст не короче 10 символов.' : ''
  titleInput.classList.toggle('invalid', title.length < 3)
  bodyInput.classList.toggle('invalid', body.length < 10)
  titleInput.setAttribute('aria-invalid', title.length < 3)
  bodyInput.setAttribute('aria-invalid', body.length < 10)

  if (title.length < 3 || body.length < 10) {
    return
  }

  publishButton.disabled = true
  error.hidden = true

  try {
    const response = await fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, userId: 1 })
    })

    if (!response.ok || response.status !== 201) {
      throw new Error(`Не удалось опубликовать пост (${response.status}).`)
    }

    const post = await response.json()
    postsContainer.prepend(createPost(post))
    form.reset()
  } catch (err) {
    showError(err instanceof TypeError ? 'Ошибка сети. Пост не опубликован, попробуйте ещё раз.' : err.message)
  } finally {
    publishButton.disabled = false
  }
})

postsContainer.addEventListener('click', async event => {
  const button = event.target.closest('button')
  if (!button || !postsContainer.contains(button) || button.disabled) {
    return
  }

  const id = Number(button.dataset.id)

  if (button.dataset.action === 'favorite') {
    const nextFavorites = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites, id]

    try {
      localStorage.setItem('favorite-posts', JSON.stringify(nextFavorites))
      favorites = nextFavorites
      for (const item of postsContainer.querySelectorAll(`[data-action="favorite"][data-id="${id}"]`)) {
        updateFavoriteButton(item, id)
      }
    } catch {
      showError('Не удалось сохранить избранное. Проверьте настройки браузера.')
    }
  }

  if (button.dataset.action === 'delete') {
    button.disabled = true
    error.hidden = true

    try {
      const response = await fetch(`${api}/${id}`, { method: 'DELETE' })
      if (!response.ok) {
        throw new Error(`Не удалось удалить пост (${response.status}).`)
      }
      button.closest('.post').remove()
    } catch (err) {
      showError(err instanceof TypeError ? 'Ошибка сети. Пост не удалён, попробуйте ещё раз.' : err.message)
    } finally {
      button.disabled = false
    }
  }
})

loadPosts()
