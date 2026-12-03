
import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

const Layout = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f5f7f8]">
      <Sidebar isOpen={isOpen} setIsOpen={setIsOpen} />

      <div className="min-h-screen md:ml-64">
        <Header setIsOpen={setIsOpen} />

        <main className="p-4 sm:p-5 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
