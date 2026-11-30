package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
	"golang.org/x/term"

	"mirmilowo/backend/internal/accounts"
	"mirmilowo/backend/internal/database"
)

func main() {
	email := flag.String("email", "", "Adres e-mail konta")
	role := flag.String("role", accounts.RoleResident, "mieszkaniec albo admin")
	flag.Parse()
	*email = strings.TrimSpace(*email)
	if !accounts.ValidEmail(*email) {
		log.Fatal("Podaj poprawny adres e-mail przez -email")
	}
	if *role != accounts.RoleAdmin && *role != accounts.RoleResident {
		log.Fatal("Rola: admin albo mieszkaniec")
	}
	fmt.Fprint(os.Stderr, "Hasło (12–72 bajty, wpisywane niewidocznie): ")
	password, err := term.ReadPassword(int(os.Stdin.Fd()))
	fmt.Fprintln(os.Stderr)
	if err != nil {
		log.Fatal("Uruchom polecenie w interaktywnym terminalu: ", err)
	}
	if len(password) < accounts.MinPasswordBytes || len(password) > accounts.MaxPasswordBytes {
		log.Fatal("Hasło musi zawierać 12–72 bajty")
	}
	hash, err := bcrypt.GenerateFromPassword(password, accounts.PasswordCost)
	clear(password)
	if err != nil {
		log.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	db, err := database.Open(ctx)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()
	// Deliberately no upsert: rerunning cannot silently replace a password or role.
	if _, err = db.ExecContext(ctx, "INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, ?)",
		*email, string(hash), *role, accounts.StatusActive); err != nil {
		log.Fatal("Nie utworzono konta (sprawdź m.in. czy e-mail już istnieje): ", err)
	}
	fmt.Printf("Utworzono konto %s (%s).\n", *email, *role)
}
