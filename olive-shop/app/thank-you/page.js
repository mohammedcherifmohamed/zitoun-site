"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function ThankYouPage() {
  const [order, setOrder] = useState(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("lastOrder");
      if (raw) setOrder(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  return (
    <main dir="rtl" style={styles.main}>
      <div style={styles.card}>
        <div style={styles.icon}>✓</div>
        <h1 style={styles.title}>شكراً لك! تم استلام طلبك بنجاح</h1>
        <p style={styles.subtitle}>
          سنتصل بك قريباً لتأكيد الطلب وتفاصيل التوصيل.
        </p>

        {order && (
          <div style={styles.summary}>
            <div style={styles.row}>
              <span>الاسم:</span>
              <strong>{order.name}</strong>
            </div>
            <div style={styles.row}>
              <span>المنتج:</span>
              <strong>
                {order.option} × {order.qty}
              </strong>
            </div>
            <div style={styles.row}>
              <span>العنوان:</span>
              <strong>
                {order.wilaya} - {order.commune}
              </strong>
            </div>
            <div style={{ ...styles.row, borderBottom: "none", paddingBottom: 0 }}>
              <span>المجموع:</span>
              <strong>{Number(order.total).toLocaleString("en-US")} دج</strong>
            </div>
          </div>
        )}

        <div style={styles.actions}>
          {order?.waUrl && (
            <a
              href={order.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={styles.waButton}
            >
              تأكيد الطلب عبر واتساب
            </a>
          )}
          <Link href="/" style={styles.backButton}>
            العودة إلى المتجر
          </Link>
        </div>
      </div>
    </main>
  );
}

const styles = {
  main: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f4f5f0",
    fontFamily: "system-ui, sans-serif",
    padding: "20px",
  },
  card: {
    width: "100%",
    maxWidth: "460px",
    background: "#fff",
    border: "1px solid #dcdfd0",
    borderRadius: "14px",
    padding: "32px 24px",
    textAlign: "center",
    boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
  },
  icon: {
    width: "56px",
    height: "56px",
    margin: "0 auto 16px",
    borderRadius: "50%",
    background: "#e1f3e1",
    color: "#2d6a2e",
    fontSize: "28px",
    fontWeight: "bold",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    margin: "0 0 8px",
    fontSize: "1.45rem",
    color: "#222",
  },
  subtitle: {
    margin: "0 0 22px",
    fontSize: "0.95rem",
    color: "#555",
  },
  summary: {
    background: "#f9faf6",
    border: "1px solid #e4e7da",
    borderRadius: "10px",
    padding: "14px 16px",
    marginBottom: "22px",
    textAlign: "right",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    padding: "8px 0",
    borderBottom: "1px solid #eceee4",
    fontSize: "0.93rem",
    color: "#333",
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  waButton: {
    display: "block",
    padding: "12px",
    borderRadius: "8px",
    background: "#25D366",
    color: "#fff",
    textDecoration: "none",
    fontWeight: 600,
    fontSize: "0.95rem",
  },
  backButton: {
    display: "block",
    padding: "12px",
    borderRadius: "8px",
    background: "#3d5a2b",
    color: "#fff",
    textDecoration: "none",
    fontWeight: 600,
    fontSize: "0.95rem",
  },
};
