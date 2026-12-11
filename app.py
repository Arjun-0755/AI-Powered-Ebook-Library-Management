from typing import Optional, Literal, Dict, Any
import time

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


class CursorEvent(BaseModel):
	"""Payload sent by the frontend describing a cursor-related event."""
	eventType: Literal["move", "click", "down", "up", "wheel", "key"] = Field(
		..., description="Type of user input/event"
	)
	x: float
	y: float
	timestamp: Optional[float] = None
	context: Optional[Dict[str, Any]] = None


class CursorSuggestion(BaseModel):
	"""Suggestion returned by the backend for the UI to apply."""
	action: Literal["none", "show_tooltip", "move_cursor", "highlight", "log"]
	tooltipText: Optional[str] = None
	targetPosition: Optional[Dict[str, float]] = None
	confidence: float = 0.5
	rationale: Optional[str] = None
	prompt: Optional[str] = None


app = FastAPI(title="Cursor AI Backend", version="0.1.0")


# Allow local development from any origin. Tighten in production.
app.add_middleware(
	CORSMiddleware,
	allow_origins=["*"],
	allow_credentials=True,
	allow_methods=["*"],
	allow_headers=["*"],
)


# Serve the static frontend from ./static (index.html at "/")
app.mount("/", StaticFiles(directory="static", html=True), name="static")


@app.get("/health")
def health() -> Dict[str, str]:
	return {"status": "ok"}


def build_prompt(event: CursorEvent) -> str:
	"""Construct a prompt describing the current UI context and user input."""
	lines = [
		"You are CursorAI assisting interactive UI with subtle, helpful cursor behaviors.",
		f"Event: {event.eventType}",
		f"Position: ({event.x:.1f}, {event.y:.1f})",
		f"Timestamp: {event.timestamp or time.time():.3f}",
		f"Context: {event.context or {}}",
		"Return a concise suggestion: tooltip text (if any) and whether to gently nudge the cursor ring toward interesting UI elements.",
	]
	return "\n".join(lines)


def rule_based_suggestion(event: CursorEvent) -> CursorSuggestion:
	"""A lightweight heuristic in place of a real LLM. Replace with model call later."""
	prompt = build_prompt(event)

	if event.eventType == "click":
		return CursorSuggestion(
			action="show_tooltip",
			tooltipText="Click registered",
			confidence=0.9,
			rationale="Confirm user click with subtle feedback",
			prompt=prompt,
		)

	if event.eventType == "move":
		# Example: if near top-left corner, suggest a small nudge toward the content area
		if event.x < 120 and event.y < 120:
			return CursorSuggestion(
				action="move_cursor",
				targetPosition={"x": event.x + 12.0, "y": event.y + 12.0},
				confidence=0.6,
				rationale="Nudge toward primary content region",
				prompt=prompt,
			)
		return CursorSuggestion(
			action="none",
			confidence=0.3,
			rationale="No intervention needed",
			prompt=prompt,
		)

	if event.eventType == "key":
		key = (event.context or {}).get("key")
		return CursorSuggestion(
			action="show_tooltip",
			tooltipText=f"Key: {key}" if key else "Key pressed",
			confidence=0.7,
			rationale="Acknowledge key input to the user",
			prompt=prompt,
		)

	return CursorSuggestion(
		action="none",
		confidence=0.2,
		rationale="Default fallback",
		prompt=prompt,
	)


@app.post("/api/cursor", response_model=CursorSuggestion)
async def cursor_endpoint(event: CursorEvent, request: Request) -> CursorSuggestion:
	# In production, replace this with a call to your AI provider using `build_prompt(event)`.
	return rule_based_suggestion(event)


