export default function PageHeader({ eyebrow, title, description, actions }) {
  return <div className="view-heading">
    <div>
      {eyebrow && <p className="y-eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {description && <p className="view-description">{description}</p>}
    </div>
    {actions && <div className="view-actions">{actions}</div>}
  </div>
}
