// The dish photo, or its emoji when it has no photo
export default function DishImage({ item, small = false }) {
  if (item.imageUrl) {
    return <img src={item.imageUrl} alt={item.name} loading="lazy" className={small ? 'dish-thumb' : 'dish-photo'} />;
  }
  return (
    <div className={small ? 'dish-thumb emoji' : 'dish-emoji'} aria-hidden="true">
      {item.emoji || '🍽️'}
    </div>
  );
}
