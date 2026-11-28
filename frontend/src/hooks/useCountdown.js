import { useState, useEffect } from 'react';

export const useCountdown = (initialSeconds = 0) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft]);

  const startCountdown = (duration) => {
    setSecondsLeft(duration);
  };

  return {
    secondsLeft,
    isActive: secondsLeft > 0,
    startCountdown
  };
};
