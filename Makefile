# Set VM to your server, for example:  make deploy VM=ubuntu@203.0.113.10
VM ?=
SSH_PORT ?= 2222
# Oracle AMD micro and Google e2-micro: amd64. Oracle Ampere (Arm): arm64.
ARCH ?= amd64

.PHONY: preview run build-linux deploy

# See it in your own terminal, no SSH.
preview:
	go run . -local

# Local SSH server. Connect with: ssh -p 23234 localhost
run:
	go run .

# Build the server for the VM.
build-linux:
	GOOS=linux GOARCH=$(ARCH) CGO_ENABLED=0 go build -o dist/sayerhs-ssh .

deploy: build-linux
	@test -n "$(VM)" || (echo "Set VM, e.g. make deploy VM=ubuntu@1.2.3.4" && exit 1)
	scp -P $(SSH_PORT) dist/sayerhs-ssh $(VM):/tmp/sayerhs-ssh
	ssh -p $(SSH_PORT) $(VM) 'sudo install -o sayerhs -g sayerhs -m 755 /tmp/sayerhs-ssh /opt/sayerhs-ssh/sayerhs-ssh && sudo systemctl restart sayerhs-ssh'
