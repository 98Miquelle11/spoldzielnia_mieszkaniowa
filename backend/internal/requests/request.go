package requests

import "time"

type Status string

const (
	Submitted  Status = "submitted"
	InProgress Status = "in_progress"
	Closed     Status = "closed"
	Rejected   Status = "rejected"
)

func (s Status) CanChangeTo(next Status) bool {
	switch s {
	case Submitted:
		return next == InProgress || next == Rejected
	case InProgress:
		return next == Closed || next == Rejected
	default:
		return false
	}
}

type Input struct {
	Type               string `json:"type"`
	Subject            string `json:"subject"`
	Description        string `json:"description"`
	SignatureSimulated bool   `json:"signature_simulated"`
}

type Request struct {
	ID                   uint64     `json:"id"`
	UserID               uint64     `json:"user_id"`
	Type                 string     `json:"type"`
	Subject              string     `json:"subject"`
	Description          string     `json:"description"`
	SignatureSimulatedAt *time.Time `json:"signature_simulated_at"`
	Status               Status     `json:"status"`
	CreatedAt            time.Time  `json:"created_at"`
	UpdatedAt            time.Time  `json:"updated_at"`
}

type StatusChange struct {
	Status    Status    `json:"status"`
	ChangedBy uint64    `json:"changed_by"`
	CreatedAt time.Time `json:"created_at"`
}

type AttachmentInfo struct {
	ID          uint64 `json:"id"`
	Filename    string `json:"filename"`
	ContentType string `json:"content_type"`
	SizeBytes   int    `json:"size_bytes"`
}

type Attachment struct {
	AttachmentInfo
	Payload []byte `json:"-"`
}

type Details struct {
	Request
	History     []StatusChange   `json:"history"`
	Attachments []AttachmentInfo `json:"attachments"`
}

// Scope carries access already established by the HTTP session guard.
type Scope struct {
	UserID uint64
	Admin  bool
}
