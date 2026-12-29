# Set VM to your server, for example:  make deploy VM=ubuntu@203.0.113.10
VM ?=
SSH_PORT ?= 2222
# Oracle AMD micro and Google e2-micro: amd64. Oracle Ampere (Arm): arm64.
ARCH ?= amd64

.PHONY: preview run release build-linux deploy preview-web deploy-web deploy-caddy

# See it in your own terminal, no SSH.
preview:
	go run . -local

# Local SSH server. Connect with: ssh -p 23234 localhost
run:
	go run .

# Build the files visitors download, for every system, into release/.
# GitHub runs this for you when you push a version tag (.github/workflows/release.yml).
TARGETS = darwin_arm64 darwin_amd64 linux_arm64 linux_amd64 windows_arm64 windows_amd64
release:
	rm -rf release && mkdir -p release
	@set -e; for t in $(TARGETS); do \
	  os=$${t%_*}; arch=$${t#*_}; out=release/sayerhs_$$t; \
	  if [ $$os = windows ]; then out=$$out.exe; fi; echo "$$out"; \
	  CGO_ENABLED=0 GOOS=$$os GOARCH=$$arch go build -trimpath -ldflags="-s -w" -o $$out .; \
	  if [ $$os != windows ]; then gzip -9 $$out; fi; \
	done
	cd release && { command -v sha256sum >/dev/null && sha256sum sayerhs_* || shasum -a 256 sayerhs_*; } > checksums.txt

# Build the server for the VM.
build-linux:
	GOOS=linux GOARCH=$(ARCH) CGO_ENABLED=0 go build -o dist/sayerhs-ssh .

deploy: build-linux
	@test -n "$(VM)" || (echo "Set VM, e.g. make deploy VM=ubuntu@1.2.3.4" && exit 1)
	scp -P $(SSH_PORT) dist/sayerhs-ssh $(VM):/tmp/sayerhs-ssh
	ssh -p $(SSH_PORT) $(VM) 'sudo install -o sayerhs -g sayerhs -m 755 /tmp/sayerhs-ssh /opt/sayerhs-ssh/sayerhs-ssh && sudo systemctl restart sayerhs-ssh'

# --- The web page at https://term.sayerhs.com (web/) ---

# See the page on your Mac at http://localhost:8080
preview-web:
	python3 -m http.server 8080 --directory web

# Upload web/ to the VM. The terminal app is not touched.
deploy-web:
	@test -n "$(VM)" || (echo "Set VM, e.g. make deploy-web VM=you@term.sayerhs.com" && exit 1)
	COPYFILE_DISABLE=1 tar -czf - -C web . | ssh -p $(SSH_PORT) $(VM) 'set -e; rm -rf /tmp/term-web; mkdir /tmp/term-web; tar -xzf - -C /tmp/term-web; test -s /tmp/term-web/index.html; sudo mkdir -p /var/www/term; sudo cp -R /tmp/term-web/. /var/www/term/; sudo chown -R root:root /var/www/term; sudo chmod -R u=rwX,go=rX /var/www/term; rm -rf /tmp/term-web'

# Upload deploy/Caddyfile. It is checked first, so a mistake never replaces the working one.
deploy-caddy:
	@test -n "$(VM)" || (echo "Set VM, e.g. make deploy-caddy VM=you@term.sayerhs.com" && exit 1)
	scp -P $(SSH_PORT) deploy/Caddyfile $(VM):/tmp/Caddyfile
	ssh -p $(SSH_PORT) $(VM) 'set -e; caddy validate --adapter caddyfile --config /tmp/Caddyfile; sudo install -o root -g root -m 644 /tmp/Caddyfile /etc/caddy/Caddyfile; sudo systemctl reload caddy; rm -f /tmp/Caddyfile'
