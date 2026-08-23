"""Custom exception classes for NexusAI."""


class NexusAIException(Exception):
    """Base exception for NexusAI application."""

    def __init__(
        self,
        message: str,
        error_code: str,
        status_code: int = 500,
    ):
        self.message = message
        self.error_code = error_code
        self.status_code = status_code
        super().__init__(self.message)


class NotFoundError(NexusAIException):
    """Resource not found."""

    def __init__(self, message: str = "Resource not found"):
        super().__init__(message=message, error_code="NOT_FOUND", status_code=404)


class ForbiddenError(NexusAIException):
    """Forbidden access."""

    def __init__(self, message: str = "Forbidden"):
        super().__init__(message=message, error_code="FORBIDDEN", status_code=403)


class BadRequestError(NexusAIException):
    """Bad request error."""

    def __init__(self, message: str = "Bad request"):
        super().__init__(message=message, error_code="BAD_REQUEST", status_code=400)


class ValidationError(NexusAIException):
    """Validation error."""

    def __init__(self, message: str = "Validation error"):
        super().__init__(message=message, error_code="VALIDATION_ERROR", status_code=422)


class ConflictError(NexusAIException):
    """Conflict error."""

    def __init__(self, message: str = "Conflict"):
        super().__init__(message=message, error_code="CONFLICT", status_code=409)


class InternalServerError(NexusAIException):
    """Internal server error."""

    def __init__(self, message: str = "Internal server error"):
        super().__init__(message=message, error_code="INTERNAL_ERROR", status_code=500)


class ServiceUnavailableError(NexusAIException):
    """A required external service is unavailable."""

    def __init__(self, message: str = "Required service unavailable"):
        super().__init__(message=message, error_code="SERVICE_UNAVAILABLE", status_code=503)
