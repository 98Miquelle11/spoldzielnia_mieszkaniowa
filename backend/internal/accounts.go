package accounts

import "net/mail"

const (
	RoleAdmin    = "admin"
	RoleResident = "mieszkaniec"

	StatusPending  = "pending"
	StatusActive   = "active"
	StatusRejected = "rejected"

	MinPasswordBytes = 12
	MaxPasswordBytes = 72
	PasswordCost     = 12
)

func ValidEmail(email string) bool {
	if len(email) > 254 {
		return false
	}
	address, err := mail.ParseAddress(email)
	return err == nil && address.Address == email
}
