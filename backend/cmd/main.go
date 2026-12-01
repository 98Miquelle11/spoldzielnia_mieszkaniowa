package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log"
	"os"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"

	"mirmilowo/backend/internal/accounts"
	"mirmilowo/backend/internal/database"
)

type demoAccount struct {
	email, role, status string
}

var demoAccounts = []demoAccount{
	{"admin.demo@example.test", accounts.RoleAdmin, accounts.StatusActive},
	{"mieszkaniec1.demo@example.test", accounts.RoleResident, accounts.StatusActive},
	{"mieszkaniec2.demo@example.test", accounts.RoleResident, accounts.StatusActive},
	{"oczekujacy.demo@example.test", accounts.RoleResident, accounts.StatusPending},
	{"odrzucony.demo@example.test", accounts.RoleResident, accounts.StatusRejected},
}

func main() {
	if strings.TrimSpace(os.Getenv("DB_NAME")) == "" {
		log.Fatal("Ustaw DB_NAME na nazwę osobnej bazy demonstracyjnej lub QA.")
	}
	password := []byte(os.Getenv("DEMO_PASSWORD"))
	if len(password) < accounts.MinPasswordBytes || len(password) > accounts.MaxPasswordBytes {
		log.Fatal("Ustaw DEMO_PASSWORD na hasło testowe zawierające 12–72 bajty.")
	}
	if err := seed(password); err != nil {
		clear(password)
		log.Fatal(err)
	}
	clear(password)
	for _, account := range demoAccounts {
		fmt.Printf("%s • %s • %s\n", account.email, account.role, account.status)
	}
}

func seed(password []byte) error {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	db, err := database.Open(ctx)
	if err != nil {
		return err
	}
	defer db.Close()
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	for _, account := range demoAccounts {
		if err := ensureAccount(ctx, tx, account, password); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func ensureAccount(ctx context.Context, tx *sql.Tx, account demoAccount, password []byte) error {
	var role, status, hash string
	err := tx.QueryRowContext(ctx, "SELECT role, status, password_hash FROM users WHERE email = ? FOR UPDATE",
		account.email).Scan(&role, &status, &hash)
	if errors.Is(err, sql.ErrNoRows) {
		newHash, err := bcrypt.GenerateFromPassword(password, accounts.PasswordCost)
		if err != nil {
			return err
		}
		_, err = tx.ExecContext(ctx, "INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, ?)",
			account.email, string(newHash), account.role, account.status)
		return err
	}
	if err != nil {
		return err
	}
	if role != account.role || status != account.status || bcrypt.CompareHashAndPassword([]byte(hash), password) != nil {
		return fmt.Errorf("konto %s ma już inną rolę, status lub hasło; przygotuj osobną bazę do ponownego pokazu", account.email)
	}
	return nil
}
