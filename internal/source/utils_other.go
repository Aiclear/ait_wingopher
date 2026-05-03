//go:build !windows
// +build !windows

package source

import (
	"os/exec"
	"syscall"
)

func getSysProcAttr() *syscall.SysProcAttr {
	return nil
}

func getSysProcAttrForCmd(cmd *exec.Cmd) {
}
