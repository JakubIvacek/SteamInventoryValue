import { computed, onBeforeUnmount, ref, toValue, type MaybeRefOrGetter } from 'vue'
import { useRouter } from 'vue-router'
import { parseProfileInput } from '../../shared/steamid.js'
import { ApiError, resolveProfile } from '../api/client'

/** Profile box logic shared by the home form and the compact header form: parse, resolve vanity names, navigate. */
export function useProfileLookup(appid: MaybeRefOrGetter<number>) {
  const router = useRouter()
  const input = ref('')
  const attempted = ref(false)
  const busy = ref(false)
  const error = ref<ApiError | null>(null)

  const parsed = computed(() => parseProfileInput(input.value))
  const showInvalid = computed(() => attempted.value && !parsed.value)

  let submitSeq = 0
  onBeforeUnmount(() => submitSeq++) // invalidates any in-flight resolve so it cannot navigate after we left

  async function go(steamid: string) {
    await router.push({ name: 'inventory', params: { steamid, appid: toValue(appid) } })
  }

  async function submit() {
    attempted.value = true
    error.value = null
    const p = parsed.value
    if (!p || busy.value) return
    // A 17-digit id needs no lookup. The UI never depends on resolve to decide about visibility.
    if (p.kind === 'steamid') {
      await go(p.steamid)
      return
    }
    busy.value = true
    const mine = ++submitSeq
    try {
      const { profile } = await resolveProfile(input.value)
      if (mine !== submitSeq) return // superseded by a newer submit, or the view is gone
      await go(profile.steamid)
    } catch (e) {
      if (mine !== submitSeq) return
      error.value = e instanceof ApiError ? e : new ApiError('INTERNAL', 500, 'Unknown error')
    } finally {
      if (mine === submitSeq) busy.value = false
    }
  }

  return { input, busy, error, showInvalid, submit }
}
