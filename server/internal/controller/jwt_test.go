package controller

import (
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

func TestSessionTokenRoundTrip(t *testing.T) {
	token, err := GenerateToken("test@example.com", 42)
	if err != nil {
		t.Fatal(err)
	}
	if err := VerifyToken(token); err != nil {
		t.Fatal(err)
	}
	user, err := GetUserDataFromToken(token)
	if err != nil || user.Id != 42 || user.Email != "test@example.com" {
		t.Fatalf("unexpected user: %+v, %v", user, err)
	}
}

func TestRejectInvalidSessionTokens(t *testing.T) {
	expired, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"exp": time.Now().Add(-time.Minute).Unix()}).SignedString(jwtSecret)
	if err != nil {
		t.Fatal(err)
	}
	forged, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"exp": time.Now().Add(time.Hour).Unix()}).SignedString([]byte("wrong-test-key"))
	if err != nil {
		t.Fatal(err)
	}
	unsigned, err := jwt.NewWithClaims(jwt.SigningMethodNone, jwt.MapClaims{"exp": time.Now().Add(time.Hour).Unix()}).SignedString(jwt.UnsafeAllowNoneSignatureType)
	if err != nil {
		t.Fatal(err)
	}
	future, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"iat": time.Now().Add(time.Hour).Unix(), "exp": time.Now().Add(2 * time.Hour).Unix()}).SignedString(jwtSecret)
	if err != nil {
		t.Fatal(err)
	}
	for _, token := range []string{expired, forged, unsigned, future, "not-a-token"} {
		if VerifyToken(token) == nil {
			t.Fatal("invalid token accepted")
		}
		if _, err := GetUserDataFromToken(token); err == nil {
			t.Fatal("invalid token returned a user")
		}
	}
}

func TestCodegroundTokenScope(t *testing.T) {
	token, err := GenerateCodegroundToken("ground-1", 42)
	if err != nil {
		t.Fatal(err)
	}
	claims := &CodegroundClaims{}
	parsed, err := jwt.ParseWithClaims(token, claims, func(*jwt.Token) (any, error) { return CodegroundKey("ground-1"), nil }, jwt.WithAudience("codeground"), jwt.WithIssuer("codify"), jwt.WithValidMethods([]string{"HS256"}))
	if err != nil || !parsed.Valid || claims.CodegroundId != "ground-1" || claims.UserId != 42 {
		t.Fatalf("invalid codeground claims: %+v, %v", claims, err)
	}
	if VerifyToken(token) == nil {
		t.Fatal("codeground token accepted as session token")
	}
	if _, err := jwt.Parse(token, func(*jwt.Token) (any, error) { return CodegroundKey("ground-2"), nil }); err == nil {
		t.Fatal("token accepted for another codeground")
	}
}
