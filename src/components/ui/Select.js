"use client";

import { useEffect, useId, useRef, useState } from "react";
import clsx from "clsx";
import { Check, ChevronDown } from "lucide-react";

/**
 * Liste déroulante dans le style du site, à la place du <select> du navigateur.
 * S'utilise à la souris ou au clavier (flèches, Début, Fin, Entrée, Échap,
 * ou les premières lettres d'une option).
 *
 * @param {Object} props - The component props
 * @param {string} props.value - La valeur choisie
 * @param {(value: string) => void} props.onChange - Appelé avec la nouvelle valeur
 * @param {{ value: string, label: string }[]} props.options - Les choix proposés
 * @param {string} props.label - Le nom du champ pour les lecteurs d'écran
 * @param {string} [props.className] - Les classes du bouton
 * @param {string} [props.wrapperClassName] - Les classes du conteneur
 */
export default function Select({
  value,
  onChange,
  options,
  label,
  className = "input-field",
  wrapperClassName = "",
}) {
  const id = useId();
  const containerRef = useRef(null);
  const listRef = useRef(null);
  const searchRef = useRef({ text: "", timeout: null });
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedIndex = options.findIndex((option) => option.value === value);

  // Fermer quand on clique ailleurs
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (!containerRef.current?.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Garder l'option active visible dans la liste
  useEffect(() => {
    if (!isOpen) return;
    listRef.current?.children[activeIndex]?.scrollIntoView?.({
      block: "nearest",
    });
  }, [isOpen, activeIndex]);

  const open = () => {
    setActiveIndex(Math.max(selectedIndex, 0));
    setIsOpen(true);
  };

  const choose = (index) => {
    const option = options[index];
    setIsOpen(false);
    if (option && option.value !== value) onChange(option.value);
  };

  // Aller à la première option qui commence par les lettres tapées
  const searchByLetters = (letter) => {
    const search = searchRef.current;
    clearTimeout(search.timeout);
    search.text += letter.toLowerCase();
    search.timeout = setTimeout(() => {
      search.text = "";
    }, 500);

    const index = options.findIndex((option) =>
      option.label.toLowerCase().startsWith(search.text),
    );
    if (index >= 0) setActiveIndex(index);
  };

  const handleKeyDown = (e) => {
    const isSearching = searchRef.current.text !== "";

    if (!isOpen) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        open();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, options.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, 0));
        break;
      case "Home":
        e.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        e.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        break;
      case "Tab":
        setIsOpen(false);
        break;
      case "Enter":
        e.preventDefault();
        choose(activeIndex);
        break;
      case " ":
        e.preventDefault();
        if (isSearching) searchByLetters(" ");
        else choose(activeIndex);
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          searchByLetters(e.key);
        }
    }
  };

  return (
    <div ref={containerRef} className={clsx("relative", wrapperClassName)}>
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-activedescendant={
          isOpen ? `${id}-option-${activeIndex}` : undefined
        }
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        onKeyDown={handleKeyDown}
        className={clsx(
          className,
          "flex items-center justify-between gap-2 text-left cursor-pointer",
        )}
      >
        <span className="truncate">
          {options[selectedIndex]?.label ?? options[0]?.label}
        </span>
        <ChevronDown
          className={clsx(
            "w-4 h-4 flex-shrink-0 text-gray-400 transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className="absolute left-0 top-full z-30 mt-1 min-w-full max-h-60 overflow-y-auto bg-white border border-gray-200 shadow-lg py-1"
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={index === selectedIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(index)}
              className={clsx(
                "flex items-center justify-between gap-4 px-4 py-2 text-sm font-sans whitespace-nowrap cursor-pointer",
                index === activeIndex && "bg-gray-50",
                index === selectedIndex ? "text-teal-600" : "text-gray-700",
              )}
            >
              {option.label}
              {index === selectedIndex && (
                <Check className="w-4 h-4 flex-shrink-0" />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
