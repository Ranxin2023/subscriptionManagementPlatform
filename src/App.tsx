import { useState, useEffect } from "react";
import "./App.css";
import { Trash2 } from "lucide-react";
import Chatbot from "./Chatbot";
interface Subscription {
  id: string;
  name: string;
  price: string;
  startDate: string;
  endDate: string;
}

function App() {
  const [subscriptions, setSubscriptions] =
  useState<Subscription[]>(() => {
    try {
      const saved = localStorage.getItem("subscriptions");

      return saved
        ? (JSON.parse(saved) as Subscription[]).map((item) => ({
            ...item,
            price: item.price ?? "",
          }))
        : [];
    } catch {
      return [];
    }
  });

  // Save data whenever subscriptions change
  useEffect(() => {
    localStorage.setItem(
      "subscriptions",
      JSON.stringify(subscriptions)
    );
  }, [subscriptions]);

  // Add a new subscription
  const addSubscription = () => {
    const newSubscription: Subscription = {
      id: crypto.randomUUID(),
      name: "", 
      price: "",
      startDate: "",
      endDate: "",
    };

    setSubscriptions((prev) => [...prev, newSubscription]);
  };

  // Update subscription information
  const updateSubscription = (
    id: string,
    field: "name" | "price" | "startDate" | "endDate",
    value: string
  ) => {
    setSubscriptions((prev) =>
      prev.map((subscription) =>
        subscription.id === id
          ? { ...subscription, [field]: value }
          : subscription
      )
    );
  };

  // Calculate remaining days
  const getRemainingDays = (endDate: string) => {
    if (!endDate) return null;

    const today = new Date();

    const todayUTC = Date.UTC(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    const endUTC = Date.parse(endDate);
    if (!Number.isFinite(endUTC)) return null;
    return Math.round(
      (endUTC - todayUTC) / (1000 * 60 * 60 * 24)
    );
  };
  // Delete a subscription
  const deleteSubscription = (id: string) => {
    setSubscriptions((prev) =>
      prev.filter((subscription) => subscription.id !== id)
    );
  };
  // Determine remaining time status
  const getStatus = (days: number | null) => {
    if (days === null) return "unknown";
    if (days < 0) return "expired";
    if (days <= 7) return "urgent";
    if (days <= 30) return "warning";

    return "active";
  };
  const addSubscriptionFromAI = (data: {
    name: string;
    price?: string;
    startDate: string;
    endDate: string;
  }) => {
    if (!data.name?.trim()) return;

    if (
      data.startDate &&
      data.endDate &&
      data.endDate < data.startDate
    ) {
      return;
    }
    const newSubscription: Subscription = {
      id: crypto.randomUUID(),
      name: data.name,
      price: data.price ?? "",
      startDate: data.startDate,
      endDate: data.endDate,
    };

    setSubscriptions((prev) => [
      ...prev,
      newSubscription,
    ]);
  };
    return (
    <div className="container">
      <h1>Subscription Management</h1>

      <table className="subscription-table">
        <thead>
          <tr>
            <th className="name-header">
              Subscription Name
            </th>
          <th className="price-header">
              Subscription Price
            </th>
            <th className="start-header">
              Subscription Start Date
            </th>

            <th className="end-header">
              Subscription End Date
            </th>

            <th className="remain-header">
              Time Remaining
            </th>
            <th className="action-header">
              Action
            </th>
          </tr>
        </thead>

        <tbody>
          {subscriptions.map((subscription) => {
            const days = getRemainingDays(
              subscription.endDate
            );

            return (
              <tr key={subscription.id}>
                <td>
                  <input
                    type="text"
                    placeholder="Subscription name"
                    value={subscription.name}
                    onChange={(e) =>
                      updateSubscription(
                        subscription.id,
                        "name",
                        e.target.value
                      )
                    }
                  />
                </td>

                <td>
                  <input
                    type="text"
                    placeholder="Subscription price"
                    value={subscription.price}
                    onChange={(e) =>
                      updateSubscription(
                        subscription.id,
                        "price",
                        e.target.value
                      )
                    }
                  />
                </td>

                <td>
                  <input
                    type="date"
                    min={subscription.endDate || undefined}
                    value={subscription.startDate}
                    onChange={(e) =>
                      updateSubscription(
                        subscription.id,
                        "startDate",
                        e.target.value
                      )
                    }
                  />
                </td>
                <td>
                  <input
                    type="date"
                    min={subscription.startDate || undefined}
                    value={subscription.endDate}
                    onChange={(e) =>
                      updateSubscription(
                        subscription.id,
                        "endDate",
                        e.target.value
                      )
                    }
                  />
                </td>
                <td className={getStatus(days)}>
                  {subscription.startDate &&
                  subscription.endDate &&
                  subscription.endDate < subscription.startDate
                    ? "Invalid date range"
                    : days === null
                    ? "—"
                    : days < 0
                    ? `Expired ${Math.abs(days)} days ago`
                    : days === 0
                    ? "Expires today"
                    : `${days} days`}
                </td>
                <td className="action-cell">
                  <button
                    className="delete-button"
                    title="Delete subscription"
                    aria-label="Delete subscription"
                    onClick={() => deleteSubscription(subscription.id)}
                  >
                    <Trash2 size={22} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <button
        className="add-button"
        onClick={addSubscription}
      >
        + Add
      </button>
      <Chatbot
        onAddSubscription={addSubscriptionFromAI}
      />
    </div>
  );
}

export default App;