#!/bin/bash

# Finder does not always inherit the PATH used by an interactive terminal.
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd -- "$(dirname -- "${BASH_SOURCE[0]}")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  # Support Node installations managed by nvm when launched from Finder.
  if [ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]; then
    . "${NVM_DIR:-$HOME/.nvm}/nvm.sh"
  fi
fi

if ! command -v node >/dev/null 2>&1; then
  printf 'Node.js was not found. Install Node.js 22 or later, then try again.\n'
  if [ -t 0 ]; then read -r -p 'Press Return to close… ' ignored; fi
  exit 1
fi

if [ "$#" -eq 0 ]; then
  set -- --port=8123
fi

printf 'Starting Trajectory. Preparation may take a moment.\n'
printf 'Open the localhost URL printed when the server is ready.\n'
printf 'Keep this window open; press Ctrl+C to stop.\n\n'
node scripts/serve.mjs "$@"
status=$?

if [ "$status" -ne 0 ] && [ "$status" -ne 130 ] && [ -t 0 ]; then
  read -r -p 'The server stopped with an error. Press Return to close… ' ignored
fi
exit "$status"
