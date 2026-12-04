import { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { subscribeToasts } from '../../lib/adminToast';

export function AdminToaster() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    return subscribeToasts((item) => {
      setItems((prev) => [...prev.slice(-2), item]);
      setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== item.id));
      }, 3200);
    });
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="adm-toast-container" role="status" aria-live="polite">
      {items.map((item) => (
        <div key={item.id} className="adm-toast">
          {item.type === 'error' ? (
            <AlertCircle size={16} className="adm-toast-icon error" />
          ) : (
            <CheckCircle2 size={16} className="adm-toast-icon success" />
          )}
          <span>{item.message}</span>
        </div>
      ))}
    </div>
  );
}
