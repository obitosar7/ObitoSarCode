import fetch from 'node-fetch'
import FormData from 'form-data'
import { fileTypeFromBuffer } from 'file-type'

const obitoUpload = async (buffer) => {
  const { ext, mime: fileMime } = await fileTypeFromBuffer(buffer)
  const form = new FormData()
  form.append('fileToUpload', buffer, `file.${ext}`)
  form.append('reqtype', 'fileupload')

  try {
    const res = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form })
    const text = await res.text()
    if (text.startsWith('https://')) return text
    throw new Error('Errorz Catbox: ' + text)
  } catch (e) {
    throw new Error(e.message)
  }
}

let handler = async (m, { conn, args, usedPrefix, command }) => {
  if (!args[0] && !m.quoted)
    return m.reply(`❌ اكتب المطلوب وعدل على صورة بالريبلاي\nمثال:\n${usedPrefix + command} Prompt`)

  let obitoPrompt = args.join(" ")
  if (!obitoPrompt) return m.reply("⚠️ لازم تكتب المطلوب (Prompt)")

  let obitoMsg = m.quoted ? m.quoted : m
  let mime = (obitoMsg.msg || obitoMsg).mimetype || ''
  if (!/image/.test(mime)) return m.reply("⚠️ لازم ترد على صورة!")

  let buffer = await obitoMsg.download()
  let imageUrl = await obitoUpload(buffer)

  let apiUrl = `https://api.obito-sar.store/api/ai/photoedit/?prompt=${encodeURIComponent(obitoPrompt)}&image=${encodeURIComponent(imageUrl)}`

  try {
    await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
    let res = await fetch(apiUrl)
    if (!res.ok) throw new Error(res.statusText)

    let resultBuffer = await res.buffer()
    await conn.sendFile(m.chat, resultBuffer, 'edit.jpg', `*📌 تفضل طلبك*`, m)
    await conn.sendMessage(m.chat, { react: { text: "✅", key: m.key } })
  } catch (e) {
    console.error(e)
    m.reply("حصل خطأ أثناء معالجة الصورة")
    await conn.sendMessage(m.chat, { react: { text: "❌", key: m.key } })
  }
}

handler.command = ['عدل', 'editphoto', 'photoedit']
export default handler
