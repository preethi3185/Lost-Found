export default function ErrorMessage({ children, onDismiss }) {
  if (!children) return null

  return (
    <div className="alert alert-error" role="alert">
      <span>{children}</span>
      {onDismiss && (
        <button
          className="icon-button"
          type="button"
          aria-label="Dismiss error"
          onClick={onDismiss}
        >
          ×
        </button>
      )}
    </div>
  )
}
