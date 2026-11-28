#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

read -rsp 'Anthropic API key: ' ANTHROPIC_API_KEY
printf '\n'
read -rsp 'ElevenLabs API key: ' ELEVENLABS_API_KEY
printf '\n'
read -rp 'ElevenLabs agent ID: ' ELEVENLABS_AGENT_ID
read -rsp 'App access token (press Enter to generate one): ' APP_ACCESS_TOKEN
printf '\n'
APP_ACCESS_TOKEN="${APP_ACCESS_TOKEN:-$(openssl rand -hex 32)}"
if [[ -z "$ANTHROPIC_API_KEY" || -z "$ELEVENLABS_API_KEY" || -z "$ELEVENLABS_AGENT_ID" || ${#APP_ACCESS_TOKEN} -lt 32 ]]; then
  printf 'Both API keys, an agent ID and an access token of at least 32 characters are required.\n' >&2
  exit 1
fi

umask 077
secret_file="$(mktemp)"
trap 'rm -f "$secret_file"' EXIT
export ANTHROPIC_API_KEY ELEVENLABS_API_KEY ELEVENLABS_AGENT_ID APP_ACCESS_TOKEN
node -e 'const keys = ["ANTHROPIC_API_KEY", "ELEVENLABS_API_KEY", "ELEVENLABS_AGENT_ID", "APP_ACCESS_TOKEN"]; process.stdout.write(JSON.stringify(Object.fromEntries(keys.map(key => [key, process.env[key]]))))' > "$secret_file"
unset ANTHROPIC_API_KEY ELEVENLABS_API_KEY ELEVENLABS_AGENT_ID
npx --yes wrangler@4 deploy --config server/wrangler.toml --secrets-file "$secret_file"
printf '\nIn GharBolo, open Settings → AI connection. Enter the HTTPS Worker URL above and this access token:\n%s\n' "$APP_ACCESS_TOKEN"
