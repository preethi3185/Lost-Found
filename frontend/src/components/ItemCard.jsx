import { Link } from 'react-router-dom'
import { imageUrl } from '../services/api'
import { itemId } from '../utils/apiData'
import StatusBadge from './StatusBadge'

export default function ItemCard({ item }) {
  const id = itemId(item)
  return (
    <article className="item-card">
      <Link className="item-card-image" to={`/items/${id}`} aria-label={`View ${item.title}`}>
        {item.imageUrl ? (
          <img src={imageUrl(item.imageUrl)} alt={item.title} loading="lazy" />
        ) : (
          <span className="image-placeholder" aria-hidden="true">
            {item.type === 'found' ? '✳' : '⌕'}
          </span>
        )}
        <span className={`type-pill type-${item.type}`}>{item.type || 'item'}</span>
      </Link>
      <div className="item-card-body">
        <div className="item-card-meta">
          <span>{item.category}</span>
          <StatusBadge status={item.status} />
        </div>
        <h3>
          <Link to={`/items/${id}`}>{item.title}</Link>
        </h3>
        <p>{item.description}</p>
        <div className="item-card-footer">
          <span>{item.location}</span>
          <span>{item.eventDate ? new Date(item.eventDate).toLocaleDateString() : ''}</span>
        </div>
      </div>
    </article>
  )
}
