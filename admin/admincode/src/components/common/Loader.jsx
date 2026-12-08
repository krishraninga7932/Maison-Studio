const Loader = ({ fullScreen = false, text = "Loading..." }) => {
  const wrapperClass = fullScreen
    ? "flex min-h-screen items-center justify-center bg-[#f2f3fb]"
    : "flex items-center justify-center py-12";

  return (
    <div className={wrapperClass}>
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#887265] border-t-transparent" />
        {text && <p className="text-sm font-medium text-gray-600">{text}</p>}
      </div>
    </div>
  );
};

export default Loader;