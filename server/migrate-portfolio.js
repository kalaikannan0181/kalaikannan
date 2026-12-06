import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const sourceFile = path.join(__dirname, 'data', 'portfolio.json')
const uploadsDirectory = path.join(__dirname, 'uploads')
const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const bucket = 'portfolio-media'

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the local environment first.')
  process.exit(1)
}

try {
  const portfolio = JSON.parse(fs.readFileSync(sourceFile, 'utf8'))
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const mediaFields = [
    portfolio.profile?.photo ? { target: portfolio.profile, field: 'photo' } : null,
    ...(portfolio.projects ?? []).map((project) => project.image ? { target: project, field: 'image' } : null),
    ...(portfolio.achievements ?? []).map((achievement) => achievement.image ? { target: achievement, field: 'image' } : null),
  ].filter(Boolean)

  for (const media of mediaFields) {
    if (!media.target[media.field].startsWith('/uploads/')) continue

    const filename = path.basename(media.target[media.field])
    const localPath = path.join(uploadsDirectory, filename)
    if (!fs.existsSync(localPath)) {
      throw new Error(`Local image is missing: ${filename}`)
    }

    const extension = path.extname(filename).toLowerCase()
    const contentTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }
    const contentType = contentTypes[extension]
    if (!contentType) throw new Error(`Unsupported image type: ${filename}`)

    const objectName = `${crypto.randomUUID()}${extension}`
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(objectName, fs.readFileSync(localPath), { contentType, cacheControl: '31536000', upsert: false })
    if (uploadError) throw uploadError

    media.target[media.field] = supabase.storage.from(bucket).getPublicUrl(objectName).data.publicUrl
  }

  const { error } = await supabase.rpc('publish_portfolio_content', {
    p_content: portfolio,
  })
  if (error) throw error
  console.log('Portfolio content was copied to Supabase.')
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Portfolio migration failed.')
  process.exit(1)
}
